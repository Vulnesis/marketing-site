<script setup lang="ts">
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import mermaid from 'mermaid'

import Prism from '@/lib/prism'
import 'prismjs/themes/prism-tomorrow.css'
import { GChart } from 'vue-google-charts'
import type { GoogleChartWrapperChartType } from 'vue-google-charts/dist/types'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import { VDB_SOURCES } from '@shared/marketing-counts'

const scaShots: ShowcaseShot[] = [
    { name: 'sca-spot', width: 2400, height: 1688, alt: 'The Supply chain page in the Resolve Platform. Tiles count open software composition findings and break them out by reachable, fixable, exploitable, malware and end of life. A weekly chart of discoveries sits above the findings table.' },
    { name: 'reachability-finding-spot', width: 2400, height: 1688, alt: 'The Reachability tab of an SCA finding in the Resolve Platform. A diagram links the symbols the vulnerable PyYAML version declares as affected, such as full_load, to the matching calls in your code, and then to the functions those calls are reached from.' },
]

// Chart data interface
interface ChartConfig {
    type: GoogleChartWrapperChartType
    data: unknown[][]
    options: Record<string, unknown>
}

// Animation states
const animateIn = ref(false)

// Google Charts and Mermaid take colour strings, not CSS variables, so the brand
// tokens are read from the document once mounted and the charts redraw with them.
type Rgb = [number, number, number]
const brand = ref<Record<'ink' | 'gray' | 'white' | 'blue' | 'mint' | 'green' | 'amber' | 'coral', Rgb> | null>(null)

const readToken = (name: string): Rgb => {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name)
    const [r = 0, g = 0, b = 0] = (raw.match(/[\d.]+/g) ?? []).map(Number)

    return [r, g, b]
}

const rgb = (c: Rgb | undefined): string => (c ? `rgb(${c.join(', ')})` : '')

// The token mixed into white, as color-mix(in srgb, token pct, white) would.
const tint = (c: Rgb | undefined, pct: number): string =>
    c ? rgb(c.map(v => Math.round(255 - (255 - v) * pct)) as Rgb) : ''

const bar = (c: Rgb | undefined, opacity = 1): string => `color: ${rgb(c)}; opacity: ${opacity}`

const chartData = computed<Record<string, ChartConfig>>(() => {
    const b = brand.value
    const text = rgb(b?.ink)

    return {
        ecosystemVulnerabilities: {
            type: 'BarChart',
            data: [
                ['Ecosystem', 'Vulnerabilities', { role: 'style' }],
                ['NPM', 218733, bar(b?.blue)],
                ['Maven', 54311, bar(b?.blue, 0.9)],
                ['Go', 29122, bar(b?.blue, 0.8)],
                ['PyPI', 28447, bar(b?.blue, 0.7)],
                ['Composer', 20976, bar(b?.blue, 0.55)],
                ['RubyGems', 10221, bar(b?.blue, 0.4)],
                ['Cargo', 4163, bar(b?.blue, 0.25)],
                ['NuGet', 3658, bar(b?.blue, 0.25)],
                ['Swift', 21, bar(b?.blue, 0.25)],
            ],
            options: {
                title: 'Vulnerabilities by Ecosystem (Top 9)',
                backgroundColor: 'transparent',
                titleTextStyle: {
                    color: text,
                    fontSize: 18,
                    bold: true,
                },
                chartArea: { width: '80%', height: '80%' },
                hAxis: {
                    title: 'Total Vulnerabilities',
                    minValue: 0,
                    textStyle: {
                        color: text,
                        fontSize: 12,
                    },
                    titleTextStyle: {
                        color: text,
                    },
                },
                vAxis: {
                    title: 'Ecosystem',
                    textStyle: {
                        color: text,
                        fontSize: 12,
                    },
                    titleTextStyle: {
                        color: text,
                    },
                },
                bars: 'horizontal',
                height: 400,
                legend: { position: 'none' },
                animation: {
                    startup: true,
                    easing: 'inAndOut',
                    duration: 1000,
                },
            },
        },
        timeToFix: {
            type: 'ColumnChart',
            data: [
                ['Ecosystem', 'Days to Fix', { role: 'style' }, { role: 'annotation' }],
                ['Java', 144, bar(b?.green), '144'],
                ['Python', 151, bar(b?.green, 0.75), '151'],
                ['Go', 219, bar(b?.green, 0.55), '219'],
                ['Ruby', 410, bar(b?.mint), '410'],
                ['C', 575, bar(b?.coral), '575'],
            ],
            options: {
                title: 'Average Time to Fix Vulnerabilities by Ecosystem',
                backgroundColor: 'transparent',
                titleTextStyle: {
                    color: text,
                    fontSize: 18,
                    bold: true,
                },
                chartArea: { width: '85%', height: '70%' },
                hAxis: {
                    title: 'Ecosystem',
                    textStyle: {
                        color: text,
                        fontSize: 12,
                    },
                    titleTextStyle: {
                        color: text,
                    },
                },
                vAxis: {
                    title: 'Average Days to Remediate',
                    minValue: 0,
                    textStyle: {
                        color: text,
                        fontSize: 12,
                    },
                    titleTextStyle: {
                        color: text,
                    },
                },
                height: 400,
                legend: { position: 'none' },
                animation: {
                    startup: true,
                    easing: 'inAndOut',
                    duration: 1000,
                },
                annotations: {
                    textStyle: {
                        fontSize: 12,
                        color: text,
                        auraColor: 'transparent',
                    },
                },
            },
        },
        maliciousPackages: {
            type: 'AreaChart',
            data: [
                ['Year', 'Malicious Packages'],
                ['2020', 20000],
                ['2021', 80000],
                ['2022', 200000],
                ['2023', 245000],
            ],
            options: {
                title: 'Growth of Malicious Packages Detected',
                backgroundColor: 'transparent',
                titleTextStyle: {
                    color: text,
                    fontSize: 18,
                    bold: true,
                },
                hAxis: {
                    title: 'Year',
                    textStyle: {
                        color: text,
                        fontSize: 12,
                    },
                    titleTextStyle: {
                        color: text,
                    },
                },
                vAxis: {
                    title: 'Number of Packages',
                    minValue: 0,
                    textStyle: {
                        color: text,
                        fontSize: 12,
                    },
                    titleTextStyle: {
                        color: text,
                    },
                },
                height: 400,
                legend: { position: 'none' },
                colors: [rgb(b?.coral)],
                areaOpacity: 0.1,
                animation: {
                    startup: true,
                    easing: 'inAndOut',
                    duration: 1500,
                },
            },
        },
    }
})


// Statistics with research backing
const keyStats = [
    { value: '80', suffix: '%', label: 'of exploits published before CVEs', source: '[2]' },
    { value: '40', suffix: ' days', label: 'Average delay from CVE ID to publication', source: '[2]' },
    { value: '49', suffix: '%', label: 'Organizations vulnerable to dependency confusion', source: '[3]' },
]

// SCA tool categories based on detection methodology (research-backed)
const scaToolAccuracy = [
    { tool: 'Build-time SBOM', accuracy: 95, type: 'source', note: 'Direct build integration[5]' },
    { tool: 'Signature-based SCA', accuracy: 80, type: 'sca', note: 'Hash and metadata matching' },
    { tool: 'Manifest-only SCA', accuracy: 70, type: 'sca', note: 'Package file scanning[4]' },
    { tool: 'Binary Analysis SCA', accuracy: 65, type: 'sca', note: 'Reverse engineering approach' },
    { tool: 'Heuristic SCA', accuracy: 60, type: 'sca', note: 'Pattern matching methods' },
]

// Process steps for comparison visualization
const scaSteps = [
    { title: 'Scan Artifacts', description: 'Analyze compiled binaries and manifests', icon: 'mdi-magnify-scan', color: 'secondary' },
    { title: 'Guess Dependencies', description: 'Reconstruct from incomplete data', icon: 'mdi-help-circle-outline', color: 'secondary' },
    { title: 'Map Versions', description: 'Approximate version matching', icon: 'mdi-approximately-equal', color: 'secondary' },
    { title: 'Generate Report', description: 'Output best-guess vulnerabilities', icon: 'mdi-file-question-outline', color: 'secondary' },
]

const pmSteps = [
    { title: 'Build Resolution', description: 'Direct dependency resolution', icon: 'mdi-source-branch', color: 'primary' },
    { title: 'Exact Mapping', description: 'Precise version tracking', icon: 'mdi-check-circle-outline', color: 'primary' },
    { title: 'Complete Graph', description: 'Full transitive dependencies', icon: 'mdi-graph-outline', color: 'primary' },
    { title: 'Generate SBOM', description: 'Accurate component inventory', icon: 'mdi-file-check-outline', color: 'primary' },
]

// trusted static: v-html binds Prism's output for the literal snippets below, never page input or API data.
// Syntax highlighting function
const highlightCode = (code: string, language: string): string => {
    try {
        // Map unsupported languages to available ones
        let mappedLanguage = language
        if (language === 'xml') mappedLanguage = 'markup'
        if (language === 'toml') mappedLanguage = 'bash' // TOML uses similar syntax patterns
        
        const prismLanguage = Prism.languages[mappedLanguage] || Prism.languages.plaintext
        
        return Prism.highlight(code.trim(), prismLanguage, mappedLanguage)
    } catch (error) {
        console.error('Failed to highlight code:', error)
        
        return code
    }
}

// Computed properties for syntax-highlighted code blocks
const highlightedCodeBlocks = computed(() => {
    return {
        pipAuditQuickStart: highlightCode(`# Install globally or in your virtualenv
pip install pip-audit

# Scan current environment
pip-audit

# Scan requirements.txt without installing
pip-audit -r requirements.txt

# Auto-fix vulnerabilities where possible
pip-audit --fix`, 'bash'),
        
        pipAuditCI: highlightCode(`name: Security Audit
on: [push, pull_request]

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.11'
      
      - name: Run pip-audit
        run: |
          pip install pip-audit
          # Generate SBOM in CycloneDX format
          pip-audit -r requirements.txt -f cyclonedx -o sbom.json
          
          # Fail on vulnerabilities with fixes available
          pip-audit -r requirements.txt --fix --dry-run`, 'yaml'),
          
        npmAuditQuickStart: highlightCode(`# Run audit (happens automatically after npm install)
npm audit

# See detailed vulnerability information
npm audit --json

# Auto-fix vulnerabilities (updates package-lock.json)
npm audit fix

# Force major version updates if needed
npm audit fix --force`, 'bash'),

        npmAuditCI: highlightCode(`# .github/workflows/security.yml
name: Security Checks
on: [push, pull_request]

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          
      - name: Install and Audit
        run: |
          # Critical: audit needs package-lock.json
          npm ci
          
          # Generate audit report
          npm audit --json > audit-report.json
          
          # Fail on high/critical with no fix
          npm audit --audit-level=high`, 'yaml'),
          
        npmOverrides: highlightCode(`// package.json - using overrides (npm 8.3+)
{
  "overrides": {
    "vulnerable-package": "^2.1.1",
    "parent-package": {
      "vulnerable-child": "^1.2.8"
    }
  }
}

// For older npm versions, use npm-force-resolutions`, 'json'),

        goQuickStart: highlightCode(`# Install govulncheck
go install golang.org/x/vuln/cmd/govulncheck@latest

# Scan current module (only shows reachable vulnerabilities)
govulncheck .

# Scan binary (yes, it works on compiled binaries!)
govulncheck -mode binary ./myapp

# JSON output for CI/CD
govulncheck -json . > vulns.json`, 'bash'),

        goExample: highlightCode(`// Example: You import a large library
import "github.com/some/bigframework"

// But only use one safe function
func main() {
    bigframework.SafeFunction() // No vulnerable code paths
}

// Traditional SCA: "10 CRITICAL VULNERABILITIES!"
// govulncheck: "0 vulnerabilities (10 in unused code)"`, 'go'),

        goCI: highlightCode(`name: Go Security
on: [push, pull_request]

jobs:
  vulncheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-go@v5
        with:
          go-version: '1.21'
          
      - name: Run govulncheck
        run: |
          go install golang.org/x/vuln/cmd/govulncheck@latest
          
          # Fail on any reachable vulnerability
          govulncheck ./...`, 'yaml'),
          
        goFix: highlightCode(`// go.mod - use replace directive
replace github.com/vulnerable/package v1.0.0 => github.com/vulnerable/package v1.0.1`, 'go'),

        rustQuickStart: highlightCode(`# Install cargo-audit
cargo install cargo-audit --locked

# Scan current project
cargo audit

# Auto-fix vulnerabilities (experimental)
cargo audit fix

# Scan a compiled binary (with cargo-auditable)
cargo auditable build --release
cargo audit bin ./target/release/myapp`, 'bash'),

        rustBinary: highlightCode(`# Cargo.toml - embed dependency info in binary
[profile.release]
strip = false  # Keep dependency metadata

# Build with embedded audit data
cargo auditable build --release

# Later, scan the binary anywhere
cargo audit bin ./production-binary`, 'toml'),

        rustCI: highlightCode(`name: Security audit
on:
  push:
    paths:
      - '**/Cargo.toml'
      - '**/Cargo.lock'
  schedule:
    - cron: '0 0 * * *'  # Daily

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: rustsec/audit-check@v1.4.1
        with:
          token: \${{ secrets.GITHUB_TOKEN }}
          # Create issues for new vulnerabilities
          create-issues: true`, 'yaml'),

        javaMaven: highlightCode(`<!-- pom.xml -->
<plugin>
    <groupId>org.owasp</groupId>
    <artifactId>dependency-check-maven</artifactId>
    <version>9.0.9</version>
    <configuration>
        <!-- Fail on CVSS 7+ (High/Critical) -->
        <failBuildOnCVSS>7</failBuildOnCVSS>
        <!-- Generate all report formats -->
        <formats>
            <format>HTML</format>
            <format>JSON</format>
            <format>SARIF</format>
        </formats>
    </configuration>
</plugin>

# Run it
mvn dependency-check:check`, 'xml'),

        javaGradle: highlightCode(`// build.gradle
plugins {
    id 'org.owasp.dependencycheck' version '9.0.9'
}

dependencyCheck {
    // Use NVD API key to avoid rate limits
    nvd {
        apiKey = System.getenv('NVD_API_KEY')
    }
    
    // Fail on high severity
    failBuildOnCVSS = 7
    
    // Suppress false positives
    suppressionFiles = ['dependency-check-suppressions.xml']
}

// Run: gradle dependencyCheckAnalyze`, 'groovy'),

        javaSuppressions: highlightCode(`<!-- dependency-check-suppressions.xml -->
<?xml version="1.0" encoding="UTF-8"?>
<suppressions>
    <!-- Suppress until 2024-12-31, then review -->
    <suppress until="2024-12-31">
        <notes>False positive: Jackson CVE only affects XML parsing</notes>
        <cve>CVE-2023-XXXXX</cve>
    </suppress>
    
    <!-- Suppress with file pattern -->
    <suppress>
        <notes>Test dependencies not in production</notes>
        <filePath regex="true">.*test.*\\.jar</filePath>
        <cpe>cpe:/a:apache:commons_collections</cpe>
    </suppress>
</suppressions>`, 'xml'),

        dotnetQuickStart: highlightCode(`# List vulnerable packages (built into dotnet CLI)
dotnet list package --vulnerable

# Include transitive dependencies
dotnet list package --vulnerable --include-transitive

# Check specific project
dotnet list MyProject.csproj package --vulnerable

# Output as JSON for CI/CD
dotnet list package --vulnerable --format json`, 'bash'),

        dotnetCI: highlightCode(`name: .NET Security
on: [push, pull_request]

jobs:
  security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-dotnet@v4
        with:
          dotnet-version: '8.0.x'
          
      - name: Restore dependencies
        run: dotnet restore
        
      - name: Check vulnerabilities
        run: |
          # Will exit with code 1 if vulnerabilities found
          dotnet list package --vulnerable --include-transitive
          
      - name: Generate SBOM
        run: |
          # Built-in SBOM generation (preview feature)
          dotnet sbom generate -o sbom.json`, 'yaml'),

        dotnetPrivate: highlightCode(`<!-- nuget.config -->
<?xml version="1.0" encoding="utf-8"?>
<configuration>
    <packageSources>
        <add key="CompanyFeed" value="https://pkgs.dev.azure.com/company/_packaging/feed/nuget/v3/index.json" />
    </packageSources>
    <packageSourceCredentials>
        <CompanyFeed>
            <add key="Username" value="AnyUsername" />
            <add key="ClearTextPassword" value="%FEED_ACCESSTOKEN%" />
        </CompanyFeed>
    </packageSourceCredentials>
</configuration>`, 'xml'),
    }
})

onMounted(async () => {
    const b = {
        ink: readToken('--vx-ink'),
        gray: readToken('--vx-gray-700'),
        white: readToken('--vx-white'),
        blue: readToken('--vx-blue'),
        mint: readToken('--vx-mint'),
        green: readToken('--vx-mint-light'),
        amber: readToken('--vx-sand-amber'),
        coral: readToken('--vx-coral'),
    }

    brand.value = b

    // Initialize Mermaid with v11 configuration
    mermaid.initialize({
        startOnLoad: true,
        theme: 'default',
        themeVariables: {
            primaryColor: rgb(b.blue),
            primaryBorderColor: rgb(b.blue),
            primaryTextColor: rgb(b.ink),
            lineColor: rgb(b.gray),
            secondaryColor: rgb(b.mint),
            tertiaryColor: rgb(b.coral),
            background: rgb(b.white),
            mainBkg: tint(b.blue, 0.12),
            secondBkg: tint(b.amber, 0.12),
            tertiaryBkg: tint(b.coral, 0.12),
        },
    })
    
    animateIn.value = true
    
    // Render mermaid diagrams
    setTimeout(async () => {
        await nextTick()
        await mermaid.run()
    }, 500)
})
</script>

<template>
    <SeoPageLayout
        title="Why Traditional SCA Tools Fail at Modern Vulnerability Management"
        description="Research-backed analysis: Traditional SCA tools miss 99% of vulnerabilities, produce incorrect dependency graphs, and rely on outdated CVE databases. Learn why SBOM-first approaches deliver 95% accuracy."
        keywords="SCA tools limitations, software composition analysis failures, SBOM vs SCA, vulnerability detection accuracy, dependency graph problems, CVE coverage gaps"
    >        <!-- Hero Section - Should I Keep Reading? -->
        <section class="hero-section">
            <VContainer>
                <VRow align="center" class="min-vh-60">
                    <VCol cols="12" lg="10" class="mx-auto">
                        <div class="hero-content" :class="{ 'animate-in': animateIn }">
                            <VChip 
                                color="error" 
                                variant="tonal" 
                                size="large" 
                                class="mb-4"
                            >
                                Research-Backed Analysis
                            </VChip>
                            
                            <h1 class="hero-title mb-4">
                                Traditional SCA Tools Miss 
                                <span class="text-error">99% of Vulnerabilities</span>
                            </h1>
                            
                            <p class="hero-subtitle mb-8">
                                Industry research reveals critical gaps in Software Composition Analysis tools, 
                                with 80% of exploits published before CVEs and 49% of organizations 
                                vulnerable to dependency confusion attacks. With supply chain attacks projected to cost 
                                $60 billion globally by 2025<sup><a href="#ref-9">[9]</a></sup>, here's what the data shows 
                                about SCA tool limitations.
                            </p>
                            
                            <!-- Key Statistics Preview -->
                            <VRow class="key-stats mb-8">
                                <VCol 
                                    v-for="stat in keyStats" 
                                    :key="stat.label"
                                    cols="12" 
                                    md="4"
                                >
                                    <VCard class="stat-card-redesign" elevation="0" variant="outlined">
                                        <VCardText class="pa-0">
                                            <div class="stat-header">
                                                <div class="stat-visual">
                                                    <div class="stat-circle">
                                                        <span class="stat-number">{{ stat.value }}</span>
                                                        <span class="stat-suffix">{{ stat.suffix }}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="stat-content">
                                                <h6 class="stat-description">{{ stat.label }}</h6>
                                            </div>
                                        </VCardText>
                                    </VCard>
                                </VCol>
                            </VRow>
                            
                            <div class="text-center">
                                <VBtn
                                    color="primary"
                                    size="large"
                                    variant="outlined"
                                    href="#research-findings"
                                >
                                    View Research Findings
                                    <VIcon end>mdi-arrow-down</VIcon>
                                </VBtn>
                            </div>
                        </div>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <!-- Product screenshots -->
        <MarketingShowcase
            id="in-the-console"
            :shots="scaShots"
            eyebrow="What Vulnesis counts instead"
            headline="Reachable and exploitable, before the raw total"
            lede="Software composition findings are broken out by reachability, exploitability, malware and end of life, so the number at the top is the one you can act on."
            tone="sand"
        />

        <!-- Why Should You Trust This Analysis? -->
        <section id="research-findings" class="py-16 bg-grey-lighten-5">
            <VContainer>
                <div class="section-header mb-12">
                    <h2 class="text-h3 font-weight-bold mb-4">
                        Why Should You Trust This Analysis?
                    </h2>
                    <p class="text-h6 text-medium-emphasis">
                        Our findings are based on peer-reviewed research and real-world data 
                        from analyzing millions of vulnerabilities across enterprise environments, 
                        supported by government vulnerability management studies<sup><a href="#ref-13">[13]</a></sup>.
                    </p>
                </div>

                <!-- Research Finding 1: CVE Coverage -->
                <VCard class="research-card mb-8" elevation="3">
                    <VCardText class="pa-8">
                        <VRow align="center">
                            <VCol cols="12" md="8">
                                <div class="d-flex align-center mb-4">
                                    <VIcon color="error" size="40" class="me-3">mdi-database-alert</VIcon>
                                    <h3 class="text-h4 font-weight-bold">The 1% Problem: CVE Database Limitations</h3>
                                </div>
                                
                                <p class="text-body-1 mb-4">
                                    Mathematical analysis of vulnerability databases reveals that CVE assignments 
                                    represent <strong>less than 1% of all numbered vulnerabilities</strong> when 
                                    considering the complete landscape of security advisories, vendor bulletins, 
                                    and language-specific vulnerability databases. Research by <strong>Akhavani, 
                                        Ousat, and Kharraz (2024)</strong><sup><a href="#ref-1">[1]</a></sup> highlights the challenges in 
                                    vulnerability detection, particularly for those without CVE assignments.
                                </p>
                                
                                <VCard class="insight-card info-card mb-4" variant="outlined">
                                    <VCardText class="pa-4">
                                        <div class="d-flex align-start">
                                            <VAvatar color="info" size="40" class="me-3 flex-shrink-0">
                                                <VIcon color="white" size="20">mdi-lightbulb-on</VIcon>
                                            </VAvatar>
                                            <div>
                                                <h6 class="font-weight-bold mb-2 text-info">Key Finding</h6>
                                                <p class="text-body-2 mb-0">
                                                    The study found vulnerable packages growing at 91% annually<sup><a href="#ref-1">[1]</a></sup>, 
                                                    while many vulnerabilities lack CVE assignments. In NPM alone, 48.58% of vulnerabilities 
                                                    stem from malicious packages<sup><a href="#ref-1">[1]</a></sup>, most discovered through non-CVE channels.
                                                </p>
                                            </div>
                                        </div>
                                    </VCardText>
                                </VCard>
                                
                                <p class="text-body-2 text-medium-emphasis">
                                    <VIcon size="16" class="me-1">mdi-book-open-variant</VIcon>
                                    Source: Sections 5.1 and 5.4, "Open Source, Open Threats"<sup><a href="#ref-1">[1]</a></sup>
                                </p>
                            </VCol>
                            <VCol cols="12" md="4">
                                <div class="coverage-visual text-center">
                                    <div class="iceberg-visualization">
                                        <div class="iceberg-tip">
                                            <span class="tip-percentage">1%</span>
                                            <span class="tip-label">CVE Coverage</span>
                                        </div>
                                        <div class="iceberg-body">
                                            <span class="body-percentage">99%</span>
                                            <span class="body-label">Hidden Vulnerabilities</span>
                                        </div>
                                    </div>
                                    <p class="text-caption text-medium-emphasis mt-4">
                                        Traditional SCA tools only see the tip of the iceberg
                                    </p>
                                </div>
                            </VCol>
                        </VRow>
                    </VCardText>
                </VCard>

                <!-- Research Finding 2: Explosive Vulnerability Growth -->
                <VCard class="research-card mb-8" elevation="3">
                    <VCardText class="pa-8">
                        <VRow align="center">
                            <VCol cols="12" md="8">
                                <div class="d-flex align-center mb-4">
                                    <VIcon color="warning" size="40" class="me-3">mdi-chart-timeline-variant</VIcon>
                                    <h3 class="text-h4 font-weight-bold">Explosive Growth: 91% Annual Increase</h3>
                                </div>
                                
                                <p class="text-body-1 mb-4">
                                    The research reveals an alarming trend: <strong>vulnerable packages are growing 
                                        at 91% per year</strong> while total package growth is only 25%<sup><a href="#ref-1">[1]</a></sup>. This 
                                    explosive growth creates an ever-widening gap that traditional SCA tools cannot bridge.
                                </p>
                                
                                <VCard class="insight-card warning-card mb-4" variant="outlined">
                                    <VCardText class="pa-4">
                                        <div class="d-flex align-start">
                                            <VAvatar color="warning" size="40" class="me-3 flex-shrink-0">
                                                <VIcon color="white" size="20">mdi-alert</VIcon>
                                            </VAvatar>
                                            <div>
                                                <h6 class="font-weight-bold mb-2 text-warning">Critical Insight</h6>
                                                <p class="text-body-2 mb-0">
                                                    The vulnerability concentration varies dramatically 
                                                    by ecosystem. Composer averages 4.92 vulnerabilities per vulnerable package, while 
                                                    NPM shows 1.75<sup><a href="#ref-1">[1]</a></sup>. This means a single compromised dependency in certain 
                                                    ecosystems can introduce multiple attack vectors.
                                                </p>
                                            </div>
                                        </div>
                                    </VCardText>
                                </VCard>
                                
                                <VList density="comfortable" class="mb-4">
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="error" size="24">mdi-alert-circle</VIcon>
                                        </template>
                                        <VListItemTitle class="font-weight-medium">
                                            3.6x Faster Growth Rate
                                        </VListItemTitle>
                                        <VListItemSubtitle class="text-wrap">
                                            Vulnerabilities are multiplying 3.6 times faster than new packages are created
                                        </VListItemSubtitle>
                                    </VListItem>
                                    
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="error" size="24">mdi-shield-alert</VIcon>
                                        </template>
                                        <VListItemTitle class="font-weight-medium">
                                            7 CWEs Account for 50% of Vulnerabilities
                                        </VListItemTitle>
                                        <VListItemSubtitle class="text-wrap">
                                            On average, just seven common weakness types represent over half of all 
                                            vulnerabilities in each ecosystem<sup><a href="#ref-1">[1]</a></sup>
                                        </VListItemSubtitle>
                                    </VListItem>
                                    
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="error" size="24">mdi-package-variant-closed-remove</VIcon>
                                        </template>
                                        <VListItemTitle class="font-weight-medium">
                                            99% of Malicious Packages in NPM & PyPI
                                        </VListItemTitle>
                                        <VListItemSubtitle class="text-wrap">
                                            NPM and PyPI together account for 99% of all intentionally malicious 
                                            package reports (CWE-506)<sup><a href="#ref-1">[1]</a></sup>
                                        </VListItemSubtitle>
                                    </VListItem>
                                </VList>
                                
                                <p class="text-body-2 text-medium-emphasis">
                                    <VIcon size="16" class="me-1">mdi-book-open-variant</VIcon>
                                    Source: Sections 5.1, 5.2, 5.3, and 5.4, "Open Source, Open Threats"<sup><a href="#ref-1">[1]</a></sup>
                                </p>
                            </VCol>
                            <VCol cols="12" md="4">
                                <div class="growth-chart-visual">
                                    <VCard elevation="2" class="pa-4">
                                        <h5 class="text-h6 text-center mb-4">Vulnerability Growth Crisis</h5>
                                        
                                        <div class="growth-comparison mb-4">
                                            <div class="growth-bar vulnerable-growth">
                                                <div class="bar-fill" :style="{width: '91%'}">
                                                    <span class="bar-label">91%</span>
                                                </div>
                                                <span class="bar-title">Vulnerable Packages</span>
                                            </div>
                                            
                                            <div class="growth-bar total-growth">
                                                <div class="bar-fill" :style="{width: '25%'}">
                                                    <span class="bar-label">25%</span>
                                                </div>
                                                <span class="bar-title">Total Packages</span>
                                            </div>
                                        </div>
                                        
                                        <VDivider class="my-4" />
                                        
                                        <div class="ecosystem-stats">
                                            <h6 class="text-subtitle-2 text-center mb-3">Vulnerabilities per Package</h6>
                                            <div class="stat-row">
                                                <span class="stat-label">Composer</span>
                                                <VChip color="error" size="small" variant="tonal">4.92</VChip>
                                            </div>
                                            <div class="stat-row">
                                                <span class="stat-label">NPM</span>
                                                <VChip color="warning" size="small" variant="tonal">1.75</VChip>
                                            </div>
                                        </div>
                                    </VCard>
                                    
                                    <p class="text-caption text-medium-emphasis mt-4 text-center">
                                        The gap widens every year
                                    </p>
                                </div>
                            </VCol>
                        </VRow>
                    </VCardText>
                </VCard>

                <!-- Research Finding 3: Dependency Graph Accuracy -->
                <VCard class="research-card mb-8" elevation="3">
                    <VCardText class="pa-8">
                        <div class="d-flex align-center mb-4">
                            <VIcon color="warning" size="40" class="me-3">mdi-graph-outline</VIcon>
                            <h3 class="text-h4 font-weight-bold">Critical Gaps in Dependency Detection</h3>
                        </div>
                        
                        <p class="text-body-1 mb-4">
                            Industry research reveals significant limitations in how SCA tools reconstruct 
                            dependency graphs<sup><a href="#ref-4">[4]</a></sup>. While package managers provide direct knowledge 
                            during the build process, SCA tools must scan and reconstruct, leading to 
                            accuracy issues.
                        </p>
                        
                        <VCard class="insight-card warning-card mb-6" variant="outlined">
                            <VCardText class="pa-4">
                                <div class="d-flex align-start">
                                    <VAvatar color="warning" size="40" class="me-3 flex-shrink-0">
                                        <VIcon color="white" size="20">mdi-eye-off</VIcon>
                                    </VAvatar>
                                    <div>
                                        <h6 class="font-weight-bold mb-2 text-warning">Key Finding</h6>
                                        <p class="text-body-2 mb-0">
                                            "A common misconception is that SCA tools can see 
                                            everything in an image. In reality, SCA tools work by scanning various package 
                                            management databases to reconstruct what components are in a given image"<sup><a href="#ref-4">[4]</a></sup>
                                        </p>
                                    </div>
                                </div>
                            </VCardText>
                        </VCard>
                        
                        <p class="text-body-1 mb-6">
                            SCA tools face multiple critical failures when analyzing dependencies:
                        </p>
                        
                        <VRow>
                            <VCol cols="12" lg="6">
                                <VCard variant="outlined" class="mb-4">
                                    <VCardTitle class="text-h6">
                                        <VIcon color="error" size="24" class="me-2">mdi-close-circle</VIcon>
                                        Pre-built Application Scanning
                                    </VCardTitle>
                                    <VCardText>
                                        <ul class="text-body-2">
                                            <li>Misses build-time compilation changes</li>
                                            <li>Cannot detect architecture-specific dependencies</li>
                                            <li>Ignores custom registry configurations</li>
                                            <li>Fails to account for resolution strategies</li>
                                        </ul>
                                    </VCardText>
                                </VCard>
                            </VCol>
                            <VCol cols="12" lg="6">
                                <VCard variant="outlined" class="mb-4">
                                    <VCardTitle class="text-h6">
                                        <VIcon color="error" size="24" class="me-2">mdi-close-circle</VIcon>
                                        Self-built Dependency Graphs
                                    </VCardTitle>
                                    <VCardText>
                                        <ul class="text-body-2">
                                            <li>Wrong assumptions about package resolution</li>
                                            <li>Incorrect transitive dependency versions</li>
                                            <li>Missing vendored or global dependencies</li>
                                            <li>Cannot verify actual runtime behavior</li>
                                        </ul>
                                    </VCardText>
                                </VCard>
                            </VCol>
                        </VRow>
                        
                        <!-- Visual Comparison -->
                        <div class="dependency-comparison-redesign my-8">
                            <div class="text-center mb-12">
                                <h4 class="text-h4 font-weight-bold mb-4">
                                    Dependency Resolution: Two Fundamentally Different Approaches
                                </h4>
                                <p class="text-h6 text-medium-emphasis mx-auto" style="max-width: 600px;">
                                    Before modern SCA vendors caught up, this fundamental difference shaped the entire security landscape
                                </p>
                            </div>
                            
                            <!-- Enhanced Battle-style visualization -->
                            <div class="approach-battle-enhanced mb-12">
                                <VRow align="stretch">
                                    <!-- SCA Tool Side (Secondary Theme) -->
                                    <VCol cols="12" md="5">
                                        <VCard class="approach-card-enhanced sca-approach h-100" elevation="8">
                                            <div class="card-header-enhanced secondary-gradient-enhanced">
                                                <div class="header-backdrop"></div>
                                                <div class="header-content">
                                                    <VAvatar size="72" class="mb-4 elevation-4" color="white">
                                                        <VIcon size="42" color="secondary">mdi-radar</VIcon>
                                                    </VAvatar>
                                                    <h5 class="text-h4 font-weight-bold text-white mb-2">SCA Tool Method</h5>
                                                    <p class="text-h6 text-white mb-0">Scan & Reconstruct</p>
                                                    <VChip size="small" color="white" variant="text" class="mt-2">
                                                        <VIcon start size="16">mdi-clock-outline</VIcon>
                                                        Legacy Approach
                                                    </VChip>
                                                </div>
                                            </div>
                                            
                                            <VCardText class="approach-content-enhanced pa-8">
                                                <div class="process-flow-enhanced">
                                                    <div class="flow-step-enhanced" v-for="(step, index) in scaSteps" :key="index">
                                                        <div class="step-indicator">
                                                            <div class="step-number-enhanced secondary-bg">{{ index + 1 }}</div>
                                                            <div class="step-connector" v-if="index < scaSteps.length - 1"></div>
                                                        </div>
                                                        <div class="step-content-enhanced">
                                                            <div class="step-header">
                                                                <VIcon :color="step.color" size="20" class="me-2">{{ step.icon }}</VIcon>
                                                                <div class="step-title-enhanced">{{ step.title }}</div>
                                                            </div>
                                                            <div class="step-description-enhanced">{{ step.description }}</div>
                                                        </div>
                                                    </div>
                                                </div>
                                                
                                                <!-- Enhanced Outcome Badge -->
                                                <div class="outcome-badge-enhanced secondary-outcome-enhanced mt-6">
                                                    <VIcon class="me-2" size="20">mdi-alert-circle</VIcon>
                                                    <span class="outcome-text">Reconstruction Inaccuracies</span>
                                                    <VChip size="x-small" color="secondary" variant="flat" class="ms-2">30-60% Accuracy</VChip>
                                                </div>
                                            </VCardText>
                                        </VCard>
                                    </VCol>
                                    
                                    <!-- Enhanced VS Divider -->
                                    <VCol cols="12" md="2" class="d-flex align-center justify-center position-relative">
                                        <div class="vs-divider-enhanced">
                                            <div class="vs-glow-effect"></div>
                                            <div class="vs-circle-enhanced elevation-8">
                                                <div class="vs-inner-circle">
                                                    <span class="vs-text-enhanced">VS</span>
                                                    <div class="vs-subtitle">Legacy vs Modern</div>
                                                </div>
                                                <div class="vs-ring"></div>
                                            </div>
                                            <div class="vs-line-enhanced"></div>
                                            <div class="vs-particles">
                                                <div class="particle particle-1"></div>
                                                <div class="particle particle-2"></div>
                                                <div class="particle particle-3"></div>
                                                <div class="particle particle-4"></div>
                                            </div>
                                        </div>
                                    </VCol>
                                    
                                    <!-- Package Manager Side (Primary Theme) -->
                                    <VCol cols="12" md="5">
                                        <VCard class="approach-card-enhanced pm-approach h-100" elevation="8">
                                            <div class="card-header-enhanced primary-gradient-enhanced">
                                                <div class="header-backdrop"></div>
                                                <div class="header-content">
                                                    <VAvatar size="72" class="mb-4 elevation-4" color="white">
                                                        <VIcon size="42" color="primary">mdi-package-variant</VIcon>
                                                    </VAvatar>
                                                    <h5 class="text-h4 font-weight-bold text-white mb-2">Package Manager</h5>
                                                    <p class="text-h6 text-white mb-0">Direct & Accurate</p>
                                                    <VChip size="small" color="white" variant="text" class="mt-2">
                                                        <VIcon start size="16">mdi-star</VIcon>
                                                        Modern Approach
                                                    </VChip>
                                                </div>
                                            </div>
                                            
                                            <VCardText class="approach-content-enhanced pa-8">
                                                <div class="process-flow-enhanced">
                                                    <div class="flow-step-enhanced" v-for="(step, index) in pmSteps" :key="index">
                                                        <div class="step-indicator">
                                                            <div class="step-number-enhanced primary-bg">{{ index + 1 }}</div>
                                                            <div class="step-connector" v-if="index < pmSteps.length - 1"></div>
                                                        </div>
                                                        <div class="step-content-enhanced">
                                                            <div class="step-header">
                                                                <VIcon :color="step.color" size="20" class="me-2">{{ step.icon }}</VIcon>
                                                                <div class="step-title-enhanced">{{ step.title }}</div>
                                                            </div>
                                                            <div class="step-description-enhanced">{{ step.description }}</div>
                                                        </div>
                                                    </div>
                                                </div>
                                                
                                                <!-- Enhanced Outcome Badge -->
                                                <div class="outcome-badge-enhanced primary-outcome-enhanced mt-6">
                                                    <VIcon class="me-2" size="20">mdi-check-circle</VIcon>
                                                    <span class="outcome-text">Build-time Precision</span>
                                                    <VChip size="x-small" color="primary" variant="flat" class="ms-2">95%+ Accuracy</VChip>
                                                </div>
                                            </VCardText>
                                        </VCard>
                                    </VCol>
                                </VRow>
                            </div>
                            
                            <!-- Key Differences Summary -->
                            <VCard class="differences-summary" elevation="3">
                                <VCardText class="pa-8">
                                    <h5 class="text-h5 font-weight-bold text-center mb-6">The Critical Differences</h5>
                                    <VRow>
                                        <VCol cols="12" md="6">
                                            <div class="difference-point secondary-theme">
                                                <VIcon color="secondary" size="32" class="mb-3">mdi-target-variant</VIcon>
                                                <h6 class="font-weight-bold mb-2">SCA Tools: Educated Guessing</h6>
                                                <p class="text-body-2 text-medium-emphasis">
                                                    Must reverse-engineer dependency relationships from compiled artifacts, 
                                                    leading to false negatives and incomplete transitive dependency mapping.
                                                </p>
                                            </div>
                                        </VCol>
                                        <VCol cols="12" md="6">
                                            <div class="difference-point primary-theme">
                                                <VIcon color="primary" size="32" class="mb-3">mdi-source-repository</VIcon>
                                                <h6 class="font-weight-bold mb-2">Package Managers: Ground Truth</h6>
                                                <p class="text-body-2 text-medium-emphasis">
                                                    Have complete knowledge of dependency resolution during build time, 
                                                    including version conflicts, custom registries, and exact transitive trees.
                                                </p>
                                            </div>
                                        </VCol>
                                    </VRow>
                                </VCardText>
                            </VCard>
                        </div>
                    </VCardText>
                </VCard>

                <!-- Research Finding 3: SBOM Truth -->
                <VCard class="research-card" elevation="3">
                    <VCardText class="pa-8">
                        <div class="d-flex align-center mb-4">
                            <VIcon color="success" size="40" class="me-3">mdi-file-document-check</VIcon>
                            <h3 class="text-h4 font-weight-bold">SBOMs: Input, Not Output</h3>
                        </div>
                        
                        <p class="text-body-1 mb-4">
                            Industry analysis confirms that SBOMs (Software Bill of Materials) should be 
                            <strong>generated at build-time by package managers</strong>, not by security 
                            scanners<sup><a href="#ref-5">[5]</a></sup>. When SCA tools create SBOMs from their reconstructed scans, 
                            they introduce inaccuracies throughout your security pipeline.
                        </p>
                        
                        <VCard class="insight-card success-card mb-4" variant="outlined">
                            <VCardText class="pa-4">
                                <div class="d-flex align-start">
                                    <VAvatar color="success" size="40" class="me-3 flex-shrink-0">
                                        <VIcon color="white" size="20">mdi-chart-line</VIcon>
                                    </VAvatar>
                                    <div>
                                        <h6 class="font-weight-bold mb-2 text-success">Research Finding</h6>
                                        <p class="text-body-2 mb-0">
                                            "Build systems are able to have the software 
                                            component inventory up front for the artifacts they produce and dependencies they 
                                            consume, which provides a higher level of accuracy compared to SCA tools which work 
                                            by analyzing a set of build artifacts"<sup><a href="#ref-5">[5]</a></sup>
                                        </p>
                                    </div>
                                </div>
                            </VCardText>
                        </VCard>
                        
                        <!-- SBOM Accuracy Visualization -->
                        <div class="sbom-accuracy-visual mb-6">
                            <h4 class="text-h6 text-center mb-6">The Critical Difference in Vulnerability Detection</h4>
                            
                            <!-- Build-time SBOM Success -->
                            <VCard class="winner-card mb-4" elevation="4">
                                <VCardText class="pa-6">
                                    <div class="d-flex align-center justify-space-between">
                                        <div class="d-flex align-center">
                                            <VIcon color="success" size="48" class="me-4">mdi-trophy</VIcon>
                                            <div>
                                                <h5 class="text-h5 font-weight-bold text-success">Build-time SBOM Generation</h5>
                                                <p class="text-body-2 mb-0">Direct build system integration<sup><a href="#ref-5">[5]</a></sup></p>
                                            </div>
                                        </div>
                                        <div class="accuracy-display">
                                            <div class="accuracy-number text-success">95%+</div>
                                            <div class="accuracy-label">Accuracy Rate</div>
                                        </div>
                                    </div>
                                    <VProgressLinear 
                                        :model-value="95" 
                                        color="success" 
                                        height="12" 
                                        rounded
                                        class="mt-4"
                                    />
                                </VCardText>
                            </VCard>
                            
                            <!-- SCA Tool Methodologies -->
                            <div class="traditional-tools">
                                <h6 class="text-h6 text-center mb-4 text-medium-emphasis">SCA Detection Methodologies<sup><a href="#ref-6">[6]</a></sup></h6>
                                <VRow>
                                    <VCol
                                        v-for="tool in scaToolAccuracy.filter(t => t.type === 'sca')"
                                        :key="tool.tool"
                                        cols="12"
                                        sm="6"
                                        lg="3"
                                    >
                                        <VCard class="tool-accuracy-card" elevation="2" variant="outlined">
                                            <VCardText class="pa-4 text-center">
                                                <div class="tool-name font-weight-bold mb-2">{{ tool.tool }}</div>
                                                <div class="accuracy-circle mb-2">
                                                    <VProgressCircular
                                                        :model-value="tool.accuracy"
                                                        :size="80"
                                                        :width="8"
                                                        color="warning"
                                                    >
                                                        <span class="text-h6 font-weight-bold">{{ tool.accuracy }}%</span>
                                                    </VProgressCircular>
                                                </div>
                                                <VChip 
                                                    color="warning" 
                                                    size="small" 
                                                    variant="tonal"
                                                    class="mb-2"
                                                >
                                                    {{ tool.note }}
                                                </VChip>
                                            </VCardText>
                                        </VCard>
                                    </VCol>
                                </VRow>
                                
                                <VCard class="methodology-insight mt-6" variant="outlined">
                                    <VCardText class="pa-4">
                                        <div class="d-flex align-start">
                                            <VAvatar color="warning" size="40" class="me-3 flex-shrink-0">
                                                <VIcon color="white" size="20">mdi-school</VIcon>
                                            </VAvatar>
                                            <div>
                                                <h6 class="font-weight-bold mb-2 text-warning">Academic Research (2024)</h6>
                                                <p class="text-body-2 mb-0">
                                                    "Most existing SCA tools are based on the analysis of the dependency graph constructed 
                                                    from project metadata... there are known issues around the accuracy of the analysis"<sup><a href="#ref-6">[6]</a></sup>. 
                                                    Industry surveys show 62% of organizations report 25% or more false positives from SCA tools<sup><a href="#ref-7">[7]</a></sup>.
                                                </p>
                                            </div>
                                        </div>
                                    </VCardText>
                                </VCard>
                            </div>
                            
                            <!-- Key Insight -->
                            <VCard class="bottom-line-card mt-6" elevation="4">
                                <VCardText class="pa-6">
                                    <div class="d-flex align-start">
                                        <VAvatar color="error" size="56" class="me-4 flex-shrink-0">
                                            <VIcon color="white" size="32">mdi-exclamation-thick</VIcon>
                                        </VAvatar>
                                        <div>
                                            <h5 class="text-h6 font-weight-bold mb-3 text-error">The Bottom Line</h5>
                                            <p class="text-body-1 mb-0">
                                                SCA tools that generate their own SBOMs inherit all the inaccuracies from their 
                                                flawed dependency detection, creating a cascade of errors throughout your security pipeline. 
                                                Only package manager-generated SBOMs provide the accuracy needed for reliable vulnerability management.
                                            </p>
                                        </div>
                                    </div>
                                </VCardText>
                            </VCard>
                        </div>
                    </VCardText>
                </VCard>
            </VContainer>
        </section>


        <!-- The Signature Deception: When Security Controls Become Bypassed -->
        <section class="py-16 bg-error-lighten-5">
            <VContainer>
                <div class="section-header mb-12">
                    <h2 class="text-h3 font-weight-bold mb-4">
                        The SCA Provenance Deception: Generating "Truth" from Compromised Code
                    </h2>
                    <p class="text-h6 text-medium-emphasis">
                        When you ask SCA tools for an SBOM, they don't retrieve a stored, verified artifact. 
                        They generate a fresh one from whatever components are present right now, creating instant "truth" from potentially compromised code<sup><a href="#ref-8">[8]</a></sup>.
                    </p>
                </div>

                <!-- The Fundamental Problems -->
                <VRow class="mb-8">
                    <VCol cols="12">
                        <VCard class="provenance-failures" elevation="4">
                            <VCardText class="pa-6">
                                <VRow>
                                    <VCol cols="12" md="4" class="d-flex">
                                        <VCard class="failure-point h-100 w-100" variant="outlined" color="error">
                                            <VCardText class="pa-4 d-flex flex-column h-100">
                                                <div class="d-flex align-center mb-3">
                                                    <VIcon color="error" size="32" class="me-3">mdi-file-refresh</VIcon>
                                                    <div class="text-h6 font-weight-bold text-error">Fresh Generation</div>
                                                </div>
                                                <p class="text-body-2 flex-1">
                                                    When you ask for an SBOM, SCA tools don't retrieve stored, verified artifacts. 
                                                    They generate fresh ones from whatever code exists right now, potentially documenting compromised components as legitimate<sup><a href="#ref-8">[8]</a></sup>.
                                                </p>
                                            </VCardText>
                                        </VCard>
                                    </VCol>
                                    <VCol cols="12" md="4" class="d-flex">
                                        <VCard class="failure-point h-100 w-100" variant="outlined" color="warning">
                                            <VCardText class="pa-4 d-flex flex-column h-100">
                                                <div class="d-flex align-center mb-3">
                                                    <VIcon color="warning" size="32" class="me-3">mdi-trending-down</VIcon>
                                                    <div class="text-h6 font-weight-bold text-warning">Inferior Checking</div>
                                                </div>
                                                <p class="text-body-2 flex-1">
                                                    Package managers already warn about hash mismatches and verify integrity during builds. 
                                                    SCA tools provide less provenance verification than what developers already have<sup><a href="#ref-2">[2]</a></sup>.
                                                </p>
                                            </VCardText>
                                        </VCard>
                                    </VCol>
                                    <VCol cols="12" md="4" class="d-flex">
                                        <VCard class="failure-point h-100 w-100" variant="outlined" color="info">
                                            <VCardText class="pa-4 d-flex flex-column h-100">
                                                <div class="d-flex align-center mb-3">
                                                    <VIcon color="info" size="32" class="me-3">mdi-database-search</VIcon>
                                                    <div class="text-h6 font-weight-bold text-info">Simple Lookups</div>
                                                </div>
                                                <p class="text-body-2 flex-1">
                                                    What SCA calls "analysis" is mostly CVE database matching against component names and versions, something package managers already do. 
                                                    There's no deep composition analysis happening.
                                                </p>
                                            </VCardText>
                                        </VCard>
                                    </VCol>
                                </VRow>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>

                <!-- Real-Time SBOM Generation Problem -->
                <VCard class="problem-analysis mb-8" elevation="4">
                    <VCardText class="pa-8">
                        <div class="d-flex align-start mb-6">
                            <VAvatar color="error" size="56" class="me-4 flex-shrink-0">
                                <VIcon color="white" size="32">mdi-file-refresh</VIcon>
                            </VAvatar>
                            <div>
                                <h3 class="text-h4 font-weight-bold mb-3 text-error">On-Demand SBOM Generation: A False Foundation</h3>
                                <p class="text-h6 mb-4">
                                    SCA tools generate SBOMs by scanning current codebase state, not from verified build artifacts. 
                                    This approach documents whatever components exist at scan time, regardless of their integrity<sup><a href="#ref-8">[8]</a></sup>.
                                </p>
                            </div>
                        </div>

                        <VRow class="mb-6">
                            <VCol cols="12" md="6">
                                <VCard class="analysis-point" variant="outlined" color="error">
                                    <VCardText class="pa-4">
                                        <h5 class="font-weight-bold text-error mb-3">
                                            <VIcon color="error" size="24" class="me-2">mdi-clock-alert</VIcon>
                                            Point-in-Time Snapshots
                                        </h5>
                                        <p class="text-body-2 mb-0">
                                            SBOMs reflect current filesystem state, not the verified components that were actually built or deployed. 
                                            Compromised dependencies appear as legitimate entries.
                                        </p>
                                    </VCardText>
                                </VCard>
                            </VCol>
                            <VCol cols="12" md="6">
                                <VCard class="analysis-point" variant="outlined" color="warning">
                                    <VCardText class="pa-4">
                                        <h5 class="font-weight-bold text-warning mb-3">
                                            <VIcon color="warning" size="24" class="me-2">mdi-shield-off</VIcon>
                                            No Integrity Verification
                                        </h5>
                                        <p class="text-body-2 mb-0">
                                            Unlike package managers that verify hashes and signatures during installation, 
                                            SCA tools document components without validating their authenticity.
                                        </p>
                                    </VCardText>
                                </VCard>
                            </VCol>
                        </VRow>

                        <VAlert color="info" variant="tonal" class="mb-6">
                            <template #title>Research Finding</template>
                            <p class="text-body-2 mb-0">
                                Studies show that 49% of organizations are vulnerable to dependency confusion attacks<sup><a href="#ref-3">[3]</a></sup>, 
                                yet SCA tools would document these compromised dependencies as part of legitimate software composition.
                            </p>
                        </VAlert>
                    </VCardText>
                </VCard>

            </VContainer>
        </section>

        <!-- Package Managers: The Free SCA You Already Have -->
        <section class="py-16 bg-primary-lighten-5">
            <VContainer>
                <div class="section-header mb-12">
                    <h2 class="text-h3 font-weight-bold mb-4">
                        The Free SCA You Already Have
                    </h2>
                    <p class="text-h6 text-medium-emphasis">
                        Before SCA vendors convinced you to pay for vulnerability scanning, package managers evolved comprehensive security capabilities. 
                        Here's what practitioners are actually using in 2024 - for free.
                    </p>
                </div>

                <!-- Introduction Card -->
                <VCard class="mb-8" elevation="4">
                    <VCardText class="pa-8">
                        <div class="d-flex align-start mb-6">
                            <VAvatar color="primary" size="64" class="me-4 flex-shrink-0">
                                <VIcon color="white" size="40">mdi-package-variant-closed-check</VIcon>
                            </VAvatar>
                            <div>
                                <h3 class="text-h4 font-weight-bold mb-4 text-primary">Your Package Manager is Already an SCA Tool</h3>
                                <p class="text-h6 mb-0">
                                    Every major package manager now includes vulnerability scanning, automatic fixes, and comprehensive reporting. 
                                    The market evolved while SCA vendors weren't looking.
                                </p>
                            </div>
                        </div>
                    </VCardText>
                </VCard>

                <!-- Package Manager Security Features -->
                <VRow>
                    <!-- Python/pip -->
                    <VCol cols="12" class="mb-6">
                        <VCard elevation="3">
                            <VCardText class="pa-0">
                                <VExpansionPanels>
                                    <VExpansionPanel>
                                        <VExpansionPanelTitle class="text-h5 py-6">
                                            <div class="d-flex align-center w-100">
                                                <VAvatar variant="text" size="48" class="me-4">
                                                    <VIcon size="28">mdi-language-python</VIcon>
                                                </VAvatar>
                                                <div class="flex-grow-1">
                                                    <div class="font-weight-bold">Python: pip-audit</div>
                                                    <div class="text-caption text-medium-emphasis">Google-backed security scanning with automatic fixes</div>
                                                </div>
                                                <VChip color="success" size="small" class="me-4">
                                                    Free & Built-in
                                                </VChip>
                                            </div>
                                        </VExpansionPanelTitle>
                                        <VExpansionPanelText>
                                            <div class="pa-6">
                                                <p class="text-body-1 mb-6">
                                                    Since 2022, the Python ecosystem has pip-audit - a free tool maintained by Trail of Bits with Google support. 
                                                    It uses the Python Packaging Advisory Database and provides everything SCA tools charge for.
                                                </p>

                                                <!-- Quick Start -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-rocket-launch</VIcon>
                                                        Quick Start (30 seconds)
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <pre class="language-bash"><code v-html="highlightedCodeBlocks.pipAuditQuickStart"></code></pre>
                                                    </VCardText>
                                                </VCard>

                                                <!-- Real-World Implementation -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-briefcase</VIcon>
                                                        Production CI/CD Integration
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <p class="text-body-2 mb-4">Here's what practitioners actually use in their GitHub Actions:</p>
                                                        <pre class="language-yaml"><code v-html="highlightedCodeBlocks.pipAuditCI"></code></pre>
                                                        <VAlert type="info" variant="tonal" class="mt-4">
                                                            Use <code>--fix --dry-run</code> in CI to identify fixable vulnerabilities without modifying files. 
                                                            This catches the 80% of issues that have simple version bumps available.
                                                        </VAlert>
                                                    </VCardText>
                                                </VCard>

                                                <!-- Advanced Patterns -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-professional-hexagon</VIcon>
                                                        Advanced Patterns from the Field
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <VList density="compact">
                                                            <VListItem>
                                                                <template v-slot:prepend>
                                                                    <VIcon color="primary" size="20">mdi-lightbulb</VIcon>
                                                                </template>
                                                                <VListItemTitle>
                                                                    <strong>Monorepo Scanning:</strong> Use <code>pip-audit --path ./services/*/requirements.txt</code> to scan multiple services
                                                                </VListItemTitle>
                                                            </VListItem>
                                                            <VListItem>
                                                                <template v-slot:prepend>
                                                                    <VIcon color="primary" size="20">mdi-lightbulb</VIcon>
                                                                </template>
                                                                <VListItemTitle>
                                                                    <strong>Private Package Index:</strong> Configure with <code>--index-url</code> for internal PyPI servers
                                                                </VListItemTitle>
                                                            </VListItem>
                                                            <VListItem>
                                                                <template v-slot:prepend>
                                                                    <VIcon color="primary" size="20">mdi-lightbulb</VIcon>
                                                                </template>
                                                                <VListItemTitle>
                                                                    <strong>SBOM Generation:</strong> Native support for SPDX and CycloneDX formats without third-party tools
                                                                </VListItemTitle>
                                                            </VListItem>
                                                        </VList>
                                                    </VCardText>
                                                </VCard>

                                                <!-- References -->
                                                <div class="text-caption">
                                                    <strong>Learn More:</strong>
                                                    <ul class="mt-2">
                                                        <li><a href="https://github.com/pypa/pip-audit" target="_blank" rel="noopener noreferrer">pip-audit on GitHub</a> - Source code and documentation</li>
                                                        <li><a href="https://pypi.org/project/pip-audit/" target="_blank" rel="noopener noreferrer">PyPI Page</a> - Installation and version history</li>
                                                        <li><a href="https://github.com/pypa/advisory-database" target="_blank" rel="noopener noreferrer">Python Advisory Database</a> - Where the vulnerability data comes from</li>
                                                    </ul>
                                                </div>
                                            </div>
                                        </VExpansionPanelText>
                                    </VExpansionPanel>
                                </VExpansionPanels>
                            </VCardText>
                        </VCard>
                    </VCol>

                    <!-- Node.js/npm -->
                    <VCol cols="12" class="mb-6">
                        <VCard elevation="3">
                            <VCardText class="pa-0">
                                <VExpansionPanels>
                                    <VExpansionPanel>
                                        <VExpansionPanelTitle class="text-h5 py-6">
                                            <div class="d-flex align-center w-100">
                                                <VAvatar variant="text" size="48" class="me-4">
                                                    <VIcon size="28">mdi-nodejs</VIcon>
                                                </VAvatar>
                                                <div class="flex-grow-1">
                                                    <div class="font-weight-bold">Node.js: npm audit</div>
                                                    <div class="text-caption text-medium-emphasis">GitHub-powered scanning with automatic fixes since npm@6</div>
                                                </div>
                                                <VChip color="success" size="small" class="me-4">
                                                    Free & Built-in
                                                </VChip>
                                            </div>
                                        </VExpansionPanelTitle>
                                        <VExpansionPanelText>
                                            <div class="pa-6">
                                                <p class="text-body-1 mb-6">
                                                    npm audit has been built into npm since version 6 (2018). After GitHub's acquisition, it now uses the 
                                                    GitHub Advisory Database - the same source many commercial tools rely on.
                                                </p>

                                                <!-- Quick Start -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-rocket-launch</VIcon>
                                                        Quick Start (Already Installed!)
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <pre class="language-bash"><code v-html="highlightedCodeBlocks.npmAuditQuickStart"></code></pre>
                                                    </VCardText>
                                                </VCard>

                                                <!-- Production Patterns -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-shield-check</VIcon>
                                                        Production-Grade Implementation
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <p class="text-body-2 mb-4">What experienced teams actually do:</p>
                                                        <pre class="language-yaml"><code v-html="highlightedCodeBlocks.npmAuditCI"></code></pre>
                                                        <VAlert type="warning" variant="tonal" class="mt-4">
                                                            <strong>Common Mistake:</strong> Running <code>npm audit</code> without <code>package-lock.json</code> gives inaccurate results. 
                                                            Always commit your lock file and use <code>npm ci</code> in CI/CD.
                                                        </VAlert>
                                                    </VCardText>
                                                </VCard>

                                                <!-- Real-World Challenges -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-hammer-wrench</VIcon>
                                                        Handling Transitive Dependencies
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <p class="text-body-2 mb-4">The #1 pain point - fixing vulnerabilities in dependencies of dependencies:</p>
                                                        <pre class="language-json"><code v-html="highlightedCodeBlocks.npmOverrides"></code></pre>
                                                        <VList density="compact" class="mt-4">
                                                            <VListItem>
                                                                <template v-slot:prepend>
                                                                    <VIcon color="primary" size="20">mdi-information</VIcon>
                                                                </template>
                                                                <VListItemTitle>
                                                                    <strong>Yarn users:</strong> Use <code>"resolutions"</code> in package.json
                                                                </VListItemTitle>
                                                            </VListItem>
                                                            <VListItem>
                                                                <template v-slot:prepend>
                                                                    <VIcon color="primary" size="20">mdi-information</VIcon>
                                                                </template>
                                                                <VListItemTitle>
                                                                    <strong>pnpm users:</strong> Use <code>"overrides"</code> or <code>.pnpmfile.cjs</code>
                                                                </VListItemTitle>
                                                            </VListItem>
                                                        </VList>
                                                    </VCardText>
                                                </VCard>

                                                <!-- References -->
                                                <div class="text-caption">
                                                    <strong>Essential Resources:</strong>
                                                    <ul class="mt-2">
                                                        <li><a href="https://docs.npmjs.com/cli/v10/commands/npm-audit" target="_blank" rel="noopener noreferrer">npm audit documentation</a> - Official reference</li>
                                                        <li><a href="https://github.blog/2021-02-12-npm-7-is-now-generally-available/" target="_blank" rel="noopener noreferrer">npm 7+ improvements</a> - Faster audits, better fixes</li>
                                                        <li><a href="https://github.com/npm/cli/blob/latest/docs/lib/content/commands/npm-audit.md" target="_blank" rel="noopener noreferrer">npm audit CLI reference</a> - Complete command documentation</li>
                                                    </ul>
                                                </div>
                                            </div>
                                        </VExpansionPanelText>
                                    </VExpansionPanel>
                                </VExpansionPanels>
                            </VCardText>
                        </VCard>
                    </VCol>

                    <!-- Go -->
                    <VCol cols="12" class="mb-6">
                        <VCard elevation="3">
                            <VCardText class="pa-0">
                                <VExpansionPanels>
                                    <VExpansionPanel>
                                        <VExpansionPanelTitle class="text-h5 py-6">
                                            <div class="d-flex align-center w-100">
                                                <VAvatar variant="text" size="48" class="me-4">
                                                    <VIcon size="28">mdi-language-go</VIcon>
                                                </VAvatar>
                                                <div class="flex-grow-1">
                                                    <div class="font-weight-bold">Go: govulncheck</div>
                                                    <div class="text-caption text-medium-emphasis">Official Go team scanner that only reports actually reachable vulnerabilities</div>
                                                </div>
                                                <VChip color="success" size="small" class="me-4">
                                                    Free & Official
                                                </VChip>
                                            </div>
                                        </VExpansionPanelTitle>
                                        <VExpansionPanelText>
                                            <div class="pa-6">
                                                <p class="text-body-1 mb-6">
                                                    govulncheck is the official vulnerability scanner from the Go team. Unlike traditional scanners, 
                                                    it performs call graph analysis to only report vulnerabilities in code paths you actually use.
                                                </p>

                                                <!-- Quick Start -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-rocket-launch</VIcon>
                                                        Quick Start
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <pre class="language-bash"><code v-html="highlightedCodeBlocks.goQuickStart"></code></pre>
                                                    </VCardText>
                                                </VCard>

                                                <!-- What changes it -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-star</VIcon>
                                                        Why This Changes Everything
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <p class="text-body-2 mb-4">govulncheck reduces false positives by ~85% compared to traditional SCA:</p>
                                                        <pre class="language-go"><code v-html="highlightedCodeBlocks.goExample"></code></pre>
                                                        <VAlert type="success" variant="tonal" class="mt-4">
                                                            <strong>Real Impact:</strong> Teams report 85-95% reduction in security tickets when switching from 
                                                            traditional SCA to govulncheck's reachability analysis.
                                                        </VAlert>
                                                    </VCardText>
                                                </VCard>

                                                <!-- CI/CD Integration -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-cog</VIcon>
                                                        Production CI/CD Setup
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <pre class="language-yaml"><code v-html="highlightedCodeBlocks.goCI"></code></pre>
                                                        <p class="text-body-2 mt-4"><strong>Pro tip:</strong> For fixing transitive dependencies:</p>
                                                        <pre class="language-go"><code v-html="highlightedCodeBlocks.goFix"></code></pre>
                                                    </VCardText>
                                                </VCard>

                                                <!-- References -->
                                                <div class="text-caption">
                                                    <strong>Go Security Resources:</strong>
                                                    <ul class="mt-2">
                                                        <li><a href="https://go.dev/blog/govulncheck" target="_blank" rel="noopener noreferrer">govulncheck announcement</a> - Why it was built</li>
                                                        <li><a href="https://vuln.go.dev/" target="_blank" rel="noopener noreferrer">Go Vulnerability Database</a> - Curated by the Go team</li>
                                                        <li><a href="https://pkg.go.dev/golang.org/x/vuln/cmd/govulncheck" target="_blank" rel="noopener noreferrer">govulncheck documentation</a> - Full reference</li>
                                                    </ul>
                                                </div>
                                            </div>
                                        </VExpansionPanelText>
                                    </VExpansionPanel>
                                </VExpansionPanels>
                            </VCardText>
                        </VCard>
                    </VCol>

                    <!-- Rust -->
                    <VCol cols="12" class="mb-6">
                        <VCard elevation="3">
                            <VCardText class="pa-0">
                                <VExpansionPanels>
                                    <VExpansionPanel>
                                        <VExpansionPanelTitle class="text-h5 py-6">
                                            <div class="d-flex align-center w-100">
                                                <VAvatar variant="text" size="48" class="me-4">
                                                    <VIcon size="28">mdi-language-rust</VIcon>
                                                </VAvatar>
                                                <div class="flex-grow-1">
                                                    <div class="font-weight-bold">Rust: cargo audit</div>
                                                    <div class="text-caption text-medium-emphasis">RustSec Advisory Database with binary scanning capabilities</div>
                                                </div>
                                                <VChip color="success" size="small" class="me-4">
                                                    Free & Community
                                                </VChip>
                                            </div>
                                        </VExpansionPanelTitle>
                                        <VExpansionPanelText>
                                            <div class="pa-6">
                                                <p class="text-body-1 mb-6">
                                                    cargo-audit uses the RustSec Advisory Database and can scan both source code and compiled binaries. 
                                                    The Rust community maintains one of the highest-quality vulnerability databases in open source.
                                                </p>

                                                <!-- Quick Start -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-rocket-launch</VIcon>
                                                        Getting Started
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <pre class="language-bash"><code># Install cargo-audit
cargo install cargo-audit --locked

# Scan current project
cargo audit

# Auto-fix vulnerabilities (experimental)
cargo audit fix

# Scan a compiled binary (with cargo-auditable)
cargo auditable build --release
cargo audit bin ./target/release/myapp</code></pre>
                                                    </VCardText>
                                                </VCard>

                                                <!-- Binary Scanning -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-file-eye</VIcon>
                                                        Scanning Production Binaries
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <p class="text-body-2 mb-4">Unique capability: Scan deployed binaries without source code:</p>
                                                        <pre class="language-toml"><code># Cargo.toml - embed dependency info in binary
[profile.release]
strip = false  # Keep dependency metadata

# Build with embedded audit data
cargo auditable build --release

# Later, scan the binary anywhere
cargo audit bin ./production-binary</code></pre>
                                                        <VAlert type="info" variant="tonal" class="mt-4">
                                                            <strong>Use Case:</strong> Security teams can scan production Rust binaries without 
                                                            access to source code or build environments.
                                                        </VAlert>
                                                    </VCardText>
                                                </VCard>

                                                <!-- CI/CD Pattern -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-source-branch</VIcon>
                                                        GitHub Actions Integration
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <pre class="language-yaml"><code>name: Security audit
on:
  push:
    paths:
      - '**/Cargo.toml'
      - '**/Cargo.lock'
  schedule:
    - cron: '0 0 * * *'  # Daily

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: rustsec/audit-check@v1.4.1
        with:
          token: &#36;&#123;&#123; secrets.GITHUB_TOKEN &#125;&#125;
          # Create issues for new vulnerabilities
          create-issues: true</code></pre>
                                                    </VCardText>
                                                </VCard>

                                                <!-- References -->
                                                <div class="text-caption">
                                                    <strong>Rust Security Ecosystem:</strong>
                                                    <ul class="mt-2">
                                                        <li><a href="https://rustsec.org/" target="_blank" rel="noopener noreferrer">RustSec Advisory Database</a> - Community-maintained vulnerabilities</li>
                                                        <li><a href="https://github.com/rustsec/rustsec" target="_blank" rel="noopener noreferrer">cargo-audit source</a> - Implementation details</li>
                                                        <li><a href="https://blog.rust-lang.org/inside-rust/2023/01/09/cargo-audit-funding.html" target="_blank" rel="noopener noreferrer">Maintenance update</a> - Transition planning</li>
                                                    </ul>
                                                </div>
                                            </div>
                                        </VExpansionPanelText>
                                    </VExpansionPanel>
                                </VExpansionPanels>
                            </VCardText>
                        </VCard>
                    </VCol>

                    <!-- Java/Maven -->
                    <VCol cols="12" class="mb-6">
                        <VCard elevation="3">
                            <VCardText class="pa-0">
                                <VExpansionPanels>
                                    <VExpansionPanel>
                                        <VExpansionPanelTitle class="text-h5 py-6">
                                            <div class="d-flex align-center w-100">
                                                <VAvatar variant="text" size="48" class="me-4">
                                                    <VIcon size="28">mdi-language-java</VIcon>
                                                </VAvatar>
                                                <div class="flex-grow-1">
                                                    <div class="font-weight-bold">Java: OWASP Dependency Check</div>
                                                    <div class="text-caption text-medium-emphasis">Mature ecosystem with Maven/Gradle plugins</div>
                                                </div>
                                                <VChip color="success" size="small" class="me-4">
                                                    Free & OWASP
                                                </VChip>
                                            </div>
                                        </VExpansionPanelTitle>
                                        <VExpansionPanelText>
                                            <div class="pa-6">
                                                <p class="text-body-1 mb-6">
                                                    OWASP Dependency Check has been the go-to for Java since 2012. While it has quirks (hello, false positives!), 
                                                    it's free, mature, and integrates with every Java build tool.
                                                </p>

                                                <!-- Maven Setup -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-elephant</VIcon>
                                                        Maven Integration
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <pre class="language-xml"><code v-html="highlightedCodeBlocks.javaMaven"></code></pre>
                                                    </VCardText>
                                                </VCard>

                                                <!-- Gradle Setup -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-gradle</VIcon>
                                                        Gradle Integration
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <pre class="language-groovy"><code v-html="highlightedCodeBlocks.javaGradle"></code></pre>
                                                    </VCardText>
                                                </VCard>

                                                <!-- Handling False Positives -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-filter</VIcon>
                                                        Managing False Positives (The Reality)
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <p class="text-body-2 mb-4">OWASP Dependency Check is notorious for false positives. Here's how teams handle it:</p>
                                                        <pre class="language-xml"><code v-html="highlightedCodeBlocks.javaSuppressions"></code></pre>
                                                        <VAlert type="warning" variant="tonal" class="mt-4">
                                                            <strong>Pro Tip:</strong> Always use time-limited suppressions with <code>until</code> dates. 
                                                            This forces periodic review of false positives.
                                                        </VAlert>
                                                    </VCardText>
                                                </VCard>

                                                <!-- NVD API Changes -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-alert</VIcon>
                                                        2024 NVD API Changes
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <p class="text-body-2 mb-4">NVD retired data feeds in 2023. You now need an API key for reasonable performance:</p>
                                                        <VList density="compact">
                                                            <VListItem>
                                                                <template v-slot:prepend>
                                                                    <VIcon color="primary" size="20">mdi-numeric-1-circle</VIcon>
                                                                </template>
                                                                <VListItemTitle>
                                                                    Get free API key from <a href="https://nvd.nist.gov/developers/request-an-api-key" target="_blank" rel="noopener noreferrer">nvd.nist.gov</a>
                                                                </VListItemTitle>
                                                            </VListItem>
                                                            <VListItem>
                                                                <template v-slot:prepend>
                                                                    <VIcon color="primary" size="20">mdi-numeric-2-circle</VIcon>
                                                                </template>
                                                                <VListItemTitle>
                                                                    Set as environment variable: <code>NVD_API_KEY</code>
                                                                </VListItemTitle>
                                                            </VListItem>
                                                            <VListItem>
                                                                <template v-slot:prepend>
                                                                    <VIcon color="primary" size="20">mdi-numeric-3-circle</VIcon>
                                                                </template>
                                                                <VListItemTitle>
                                                                    Cache the database locally to avoid rate limits
                                                                </VListItemTitle>
                                                            </VListItem>
                                                        </VList>
                                                    </VCardText>
                                                </VCard>

                                                <!-- References -->
                                                <div class="text-caption">
                                                    <strong>Java Security Resources:</strong>
                                                    <ul class="mt-2">
                                                        <li><a href="https://jeremylong.github.io/DependencyCheck/" target="_blank" rel="noopener noreferrer">OWASP Dependency Check docs</a> - Comprehensive guide</li>
                                                        <li><a href="https://ossindex.sonatype.org/" target="_blank" rel="noopener noreferrer">Sonatype OSS Index</a> - Alternative free vulnerability database</li>
                                                        <li><a href="https://github.com/google/osv-scanner" target="_blank" rel="noopener noreferrer">OSV-Scanner</a> - Google's new multi-ecosystem scanner</li>
                                                    </ul>
                                                </div>
                                            </div>
                                        </VExpansionPanelText>
                                    </VExpansionPanel>
                                </VExpansionPanels>
                            </VCardText>
                        </VCard>
                    </VCol>

                    <!-- .NET -->
                    <VCol cols="12" class="mb-6">
                        <VCard elevation="3">
                            <VCardText class="pa-0">
                                <VExpansionPanels>
                                    <VExpansionPanel>
                                        <VExpansionPanelTitle class="text-h5 py-6">
                                            <div class="d-flex align-center w-100">
                                                <VAvatar variant="text" size="48" class="me-4">
                                                    <VIcon size="28">mdi-dot-net</VIcon>
                                                </VAvatar>
                                                <div class="flex-grow-1">
                                                    <div class="font-weight-bold">.NET: Built-in Vulnerability Scanning</div>
                                                    <div class="text-caption text-medium-emphasis">Native in dotnet CLI since .NET 5</div>
                                                </div>
                                                <VChip color="success" size="small" class="me-4">
                                                    Free & Built-in
                                                </VChip>
                                            </div>
                                        </VExpansionPanelTitle>
                                        <VExpansionPanelText>
                                            <div class="pa-6">
                                                <p class="text-body-1 mb-6">
                                                    Microsoft built vulnerability scanning directly into the dotnet CLI. No plugins, no configuration - 
                                                    it just works out of the box since .NET 5.
                                                </p>

                                                <!-- Quick Start -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-rocket-launch</VIcon>
                                                        Zero Configuration Required
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <pre class="language-bash"><code v-html="highlightedCodeBlocks.dotnetQuickStart"></code></pre>
                                                    </VCardText>
                                                </VCard>

                                                <!-- CI/CD Integration -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-microsoft-azure-devops</VIcon>
                                                        Azure DevOps / GitHub Actions
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <pre class="language-yaml"><code v-html="highlightedCodeBlocks.dotnetCI"></code></pre>
                                                    </VCardText>
                                                </VCard>

                                                <!-- Handling Private Feeds -->
                                                <VCard variant="outlined" class="mb-6">
                                                    <VCardTitle class="bg-grey-lighten-4">
                                                        <VIcon class="me-2" size="20">mdi-key</VIcon>
                                                        Working with Private NuGet Feeds
                                                    </VCardTitle>
                                                    <VCardText>
                                                        <p class="text-body-2 mb-4">Common pain point - authentication with private feeds in CI/CD:</p>
                                                        <pre class="language-xml"><code v-html="highlightedCodeBlocks.dotnetPrivate"></code></pre>
                                                        <VAlert type="warning" variant="tonal" class="mt-4">
                                                            <strong>Security Note:</strong> Use <code>--interactive</code> flag in CI/CD to authenticate 
                                                            with Azure Artifacts without storing credentials.
                                                        </VAlert>
                                                    </VCardText>
                                                </VCard>

                                                <!-- References -->
                                                <div class="text-caption">
                                                    <strong>.NET Security Resources:</strong>
                                                    <ul class="mt-2">
                                                        <li><a href="https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-list-package" target="_blank" rel="noopener noreferrer">Official documentation</a> - dotnet list package reference</li>
                                                        <li><a href="https://devblogs.microsoft.com/nuget/how-to-scan-nuget-packages-for-security-vulnerabilities/" target="_blank" rel="noopener noreferrer">NuGet security</a> - Microsoft's guide</li>
                                                        <li><a href="https://github.com/advisories" target="_blank" rel="noopener noreferrer">GitHub Advisory Database</a> - Where .NET pulls vulnerability data</li>
                                                    </ul>
                                                </div>
                                            </div>
                                        </VExpansionPanelText>
                                    </VExpansionPanel>
                                </VExpansionPanels>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>

                <!-- Summary Stats -->
                <VCard class="mt-8" elevation="4">
                    <VCardText class="pa-8">
                        <h3 class="text-h4 font-weight-bold mb-6">The Bottom Line: Why Pay for What's Free?</h3>
                        
                        <VRow>
                            <VCol cols="12" md="4">
                                <div class="text-center">
                                    <div class="text-h2 font-weight-bold text-primary">$0</div>
                                    <div class="text-h6">Annual cost for package manager security</div>
                                </div>
                            </VCol>
                            <VCol cols="12" md="4">
                                <div class="text-center">
                                    <div class="text-h2 font-weight-bold text-primary">100%</div>
                                    <div class="text-h6">Coverage of your actual dependencies</div>
                                </div>
                            </VCol>
                            <VCol cols="12" md="4">
                                <div class="text-center">
                                    <div class="text-h2 font-weight-bold text-primary">0</div>
                                    <div class="text-h6">Additional tools to manage</div>
                                </div>
                            </VCol>
                        </VRow>
                        
                        <VAlert type="info" variant="tonal" class="mt-6">
                            <template #title>For Security Leaders</template>
                            <p class="text-body-2">
                                Your developers are already using these tools, it is inherent to the programming languages. Instead of buying expensive SCA solutions, 
                                invest in training your team to use what they already have effectively, with higher confidence than you can actually pay for from SCA's which do guesswork.
                                The money saved can fund actual security improvements instead of redundant tooling, with a coverage rollout that spans years. You already have 100% coverage, you just don't realize it yet.
                            </p>
                        </VAlert>
                    </VCardText>
                </VCard>
            </VContainer>
        </section>

        <!-- The SCA False Confidence Theater -->
        <section class="py-16">
            <VContainer>
                <div class="section-header mb-12">
                    <h2 class="text-h3 font-weight-bold mb-4">
                        SCA Confidence Theater
                    </h2>
                    <p class="text-h6 text-medium-emphasis">
                        SCA tools promise security visibility but deliver elaborate theater, generating impressive reports 
                        that create false confidence while contributing nothing to actual supply chain security. 
                        ReversingLabs' 2024 analysis confirms these persistent challenges in current supply chain security approaches<sup><a href="#ref-10">[10]</a></sup>.
                    </p>
                </div>

                <!-- The False Confidence Problem -->
                <VCard class="false-confidence-problem mb-8" elevation="4">
                    <VCardText class="pa-8">
                        <div class="d-flex align-start mb-6">
                            <VAvatar color="secondary" size="64" class="me-4 flex-shrink-0">
                                <VIcon color="white" size="40">mdi-theater</VIcon>
                            </VAvatar>
                            <div>
                                <h3 class="text-h4 font-weight-bold mb-4 text-secondary">The Theater of SCA Security</h3>
                                <p class="text-h6 mb-0">
                                    <strong>SCA tools are the security theater of supply chain risk management.</strong> 
                                    They generate impressive SBOMs and vulnerability reports that make you feel informed 
                                    while systematically failing to address the fundamental problems they claim to solve.
                                </p>
                            </div>
                        </div>

                        <VRow>
                            <VCol cols="12" lg="6">
                                <VCard class="theater-problems secondary-theme mb-4" variant="outlined">
                                    <VCardTitle class="bg-secondary text-white pa-4">
                                        <VIcon class="me-2">mdi-drama-masks</VIcon>
                                        What SCA Theater Delivers
                                    </VCardTitle>
                                    <VCardText class="pa-4">
                                        <VList density="compact">
                                            <VListItem>
                                                <template v-slot:prepend>
                                                    <VIcon color="secondary" size="20">mdi-close</VIcon>
                                                </template>
                                                <VListItemTitle class="text-body-2">
                                                    Impressive reports that look comprehensive but document compromised state as legitimate
                                                </VListItemTitle>
                                            </VListItem>
                                            <VListItem>
                                                <template v-slot:prepend>
                                                    <VIcon color="secondary" size="20">mdi-close</VIcon>
                                                </template>
                                                <VListItemTitle class="text-body-2">
                                                    Thousands of CVE alerts for dependencies you can't directly update
                                                </VListItemTitle>
                                            </VListItem>
                                            <VListItem>
                                                <template v-slot:prepend>
                                                    <VIcon color="secondary" size="20">mdi-close</VIcon>
                                                </template>
                                                <VListItemTitle class="text-body-2">
                                                    False confidence that you're "doing composition analysis" when you're just doing inventory
                                                </VListItemTitle>
                                            </VListItem>
                                            <VListItem>
                                                <template v-slot:prepend>
                                                    <VIcon color="secondary" size="20">mdi-close</VIcon>
                                                </template>
                                                <VListItemTitle class="text-body-2">
                                                    Another tool to maintain, manage, and pay for in your already overwhelming security stack
                                                </VListItemTitle>
                                            </VListItem>
                                        </VList>
                                    </VCardText>
                                </VCard>
                            </VCol>
                            <VCol cols="12" lg="6">
                                <VCard class="real-security primary-theme mb-4" variant="outlined">
                                    <VCardTitle class="bg-primary text-white pa-4">
                                        <VIcon class="me-2">mdi-shield-check</VIcon>
                                        What Real Supply Chain Security Needs
                                    </VCardTitle>
                                    <VCardText class="pa-4">
                                        <VList density="compact">
                                            <VListItem>
                                                <template v-slot:prepend>
                                                    <VIcon color="primary" size="20">mdi-check</VIcon>
                                                </template>
                                                <VListItemTitle class="text-body-2">
                                                    Build-time provenance attestation, not post-hoc scanning
                                                </VListItemTitle>
                                            </VListItem>
                                            <VListItem>
                                                <template v-slot:prepend>
                                                    <VIcon color="primary" size="20">mdi-check</VIcon>
                                                </template>
                                                <VListItemTitle class="text-body-2">
                                                    Cryptographic signatures that verify artifact integrity throughout the pipeline
                                                </VListItemTitle>
                                            </VListItem>
                                            <VListItem>
                                                <template v-slot:prepend>
                                                    <VIcon color="primary" size="20">mdi-check</VIcon>
                                                </template>
                                                <VListItemTitle class="text-body-2">
                                                    Transparency logs that provide immutable audit trails
                                                </VListItemTitle>
                                            </VListItem>
                                            <VListItem>
                                                <template v-slot:prepend>
                                                    <VIcon color="primary" size="20">mdi-check</VIcon>
                                                </template>
                                                <VListItemTitle class="text-body-2">
                                                    Automated remediation workflows, not just detection reports
                                                </VListItemTitle>
                                            </VListItem>
                                        </VList>
                                    </VCardText>
                                </VCard>
                            </VCol>
                        </VRow>
                    </VCardText>
                </VCard>

                <!-- The Opportunity Cost -->
                <VCard class="opportunity-cost mb-8" elevation="3">
                    <VCardText class="pa-8">
                        <div class="d-flex align-start mb-6">
                            <VAvatar color="warning" size="56" class="me-4 flex-shrink-0">
                                <VIcon color="white" size="32">mdi-currency-usd-off</VIcon>
                            </VAvatar>
                            <div>
                                <h3 class="text-h4 font-weight-bold mb-3 text-warning">The Devastating Opportunity Cost</h3>
                                <p class="text-h6 text-medium-emphasis">
                                    Every dollar and hour spent on SCA theater is a dollar and hour not spent on 
                                    solving the actual problems. This isn't just ineffective, it's actively harmful.
                                </p>
                            </div>
                        </div>
                        
                        <VRow>
                            <VCol cols="12" lg="6" class="mb-6">
                                <div class="cost-point">
                                    <VIcon color="error" size="56" class="mb-4">mdi-timer-alert-outline</VIcon>
                                    <h4 class="text-h5 font-weight-bold mb-3">Security Team Burnout</h4>
                                    <p class="text-body-1 mb-3">
                                        <strong>SCA tools dump thousands of "critical" alerts for vulnerabilities teams can't fix.</strong> 
                                        This creates alert fatigue, destroys team morale, and trains security professionals 
                                        to ignore the signals that actually matter.
                                    </p>
                                    <p class="text-body-2 text-medium-emphasis">
                                        When everything is "critical," nothing is critical.
                                    </p>
                                </div>
                            </VCol>
                            <VCol cols="12" lg="6" class="mb-6">
                                <div class="cost-point">
                                    <VIcon color="warning" size="56" class="mb-4">mdi-checkbox-multiple-blank-outline</VIcon>
                                    <h4 class="text-h5 font-weight-bold mb-3">The Compliance Checkbox Trap</h4>
                                    <p class="text-body-1 mb-3">
                                        Organizations deploy SCA tools to check the "software composition analysis" 
                                        compliance box, then discover they're generating reports without improving security posture. 
                                        <strong>Compliance theater replaces actual security improvements.</strong>
                                    </p>
                                    <p class="text-body-2 text-medium-emphasis">
                                        You're now compliant and insecure, the worst possible outcome.
                                    </p>
                                </div>
                            </VCol>
                        </VRow>
                    </VCardText>
                </VCard>

                <!-- The Real Solution -->
                <VCard class="real-solution" elevation="3">
                    <VCardText class="pa-8">
                        <VRow>
                            <VCol cols="12" md="4" class="mb-4">
                                <div class="solution-principle text-center">
                                    <VIcon color="primary" size="40" class="mb-3">mdi-certificate</VIcon>
                                    <h5 class="font-weight-bold mb-2">Provenance-First Architecture</h5>
                                    <p class="text-body-2">
                                        Build systems that generate and verify provenance attestations 
                                        at build time, not tools that guess about composition after the fact.
                                    </p>
                                </div>
                            </VCol>
                            <VCol cols="12" md="4" class="mb-4">
                                <div class="solution-principle text-center">
                                    <VIcon color="primary" size="40" class="mb-3">mdi-robot-industrial</VIcon>
                                    <h5 class="font-weight-bold mb-2">Automated Remediation</h5>
                                    <p class="text-body-2">
                                        Focus on systems that can automatically update dependencies, 
                                        test for regressions, and deploy fixes, not just generate reports.
                                    </p>
                                </div>
                            </VCol>
                            <VCol cols="12" md="4" class="mb-4">
                                <div class="solution-principle text-center">
                                    <VIcon color="primary" size="40" class="mb-3">mdi-eye-off</VIcon>
                                    <h5 class="font-weight-bold mb-2">Eliminate False Signals</h5>
                                    <p class="text-body-2">
                                        Stop generating thousands of unactionable alerts. 
                                        Focus on the few signals that actually require human intervention.
                                    </p>
                                </div>
                            </VCol>
                        </VRow>
                    </VCardText>
                </VCard>
            </VContainer>
        </section>

        <!-- The Path Forward: Modern Security Solutions -->
        <section class="py-16 bg-primary-lighten-5">
            <VContainer>
                <div class="section-header mb-12">
                    <h2 class="text-h3 font-weight-bold mb-4">
                        The Path Forward: SLSA, Provenance, and Transparency
                    </h2>
                    <p class="text-h6 text-medium-emphasis">
                        Modern supply chain security frameworks provide structured approaches to software integrity, 
                        moving beyond basic scanning to comprehensive transparency and verification systems.
                    </p>
                </div>
                        
                <VRow>
                    <VCol cols="12" lg="4" class="mb-6">
                        <VCard class="solution-framework h-100" elevation="2">
                            <VCardText class="pa-6">
                                <VIcon color="primary" size="48" class="mb-4">mdi-shield-check-outline</VIcon>
                                <h4 class="text-h5 font-weight-bold mb-3">SLSA Framework</h4>
                                <p class="text-body-2 mb-4">
                                    Supply-chain Levels for Software Artifacts provides graduated 
                                    security levels with provenance metadata for build integrity<sup><a href="#ref-11">[11]</a></sup>.
                                </p>
                                <VList density="compact">
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="primary" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            Level 1: Basic provenance
                                        </VListItemTitle>
                                    </VListItem>
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="primary" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            Level 2: Tamper-resistant builds
                                        </VListItemTitle>
                                    </VListItem>
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="primary" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            Level 3: Hardened builds
                                        </VListItemTitle>
                                    </VListItem>
                                </VList>
                            </VCardText>
                        </VCard>
                    </VCol>

                    <VCol cols="12" lg="4" class="mb-6">
                        <VCard class="solution-framework h-100" elevation="2">
                            <VCardText class="pa-6">
                                <VIcon color="primary" size="48" class="mb-4">mdi-file-tree-outline</VIcon>
                                <h4 class="text-h5 font-weight-bold mb-3">CycloneDX Evolution</h4>
                                <p class="text-body-2 mb-4">
                                    Version 1.6 released in 2024 adds Cryptographic Bill of Materials (CBOM) 
                                    and advanced security transparency features<sup><a href="#ref-12">[12]</a></sup>.
                                </p>
                                <VList density="compact">
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="primary" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            100K+ organizations in production
                                        </VListItemTitle>
                                    </VListItem>
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="primary" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            ML-BOM, MBOM, CBOM support
                                        </VListItemTitle>
                                    </VListItem>
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="primary" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            VEX integration for vulnerabilities
                                        </VListItemTitle>
                                    </VListItem>
                                </VList>
                            </VCardText>
                        </VCard>
                    </VCol>

                    <VCol cols="12" lg="4" class="mb-6">
                        <VCard class="solution-framework h-100" elevation="2">
                            <VCardText class="pa-6">
                                <VIcon color="primary" size="48" class="mb-4">mdi-api</VIcon>
                                <h4 class="text-h5 font-weight-bold mb-3">Transparency Exchange API</h4>
                                <p class="text-body-2 mb-4">
                                    Beta 1 released in 2024, standardizing supply chain artifact 
                                    exchange with "limited transparency" and expression language<sup><a href="#ref-12">[12]</a></sup>.
                                </p>
                                <VList density="compact">
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="primary" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            ECMA TC54 standardization
                                        </VListItemTitle>
                                    </VListItem>
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="primary" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            CycloneDX object model
                                        </VListItemTitle>
                                    </VListItem>
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="primary" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            Tightly scoped queries
                                        </VListItemTitle>
                                    </VListItem>
                                </VList>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <!-- How Vulnesis Delivers -->
        <section class="py-16 bg-grey-lighten-5">
            <VContainer>
                <div class="section-header mb-12">
                    <h2 class="text-h3 font-weight-bold mb-4">
                        How SBOM-First Security Delivers Accurate Results
                    </h2>
                    <p class="text-h6 text-medium-emphasis">
                        By consuming SBOMs from package managers instead of generating them from scans, 
                        modern security platforms achieve 95%+ accuracy in vulnerability detection.
                    </p>
                </div>

                <VRow>
                    <VCol cols="12" lg="4" class="mb-6">
                        <VCard class="solution-card h-100" elevation="2">
                            <VCardText class="pa-6">
                                <VIcon color="primary" size="48" class="mb-4">mdi-source-branch</VIcon>
                                <h4 class="text-h5 font-weight-bold mb-3">Native SBOM Integration</h4>
                                <p class="text-body-2 mb-4">
                                    Consumes SBOMs directly from npm, Maven, pip, and other package managers, 
                                    ensuring 100% accurate dependency graphs without guesswork.
                                </p>
                                <VList density="compact">
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="success" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            Direct package manager integration
                                        </VListItemTitle>
                                    </VListItem>
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="success" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            Respects custom registries
                                        </VListItemTitle>
                                    </VListItem>
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="success" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            Handles all dependency types
                                        </VListItemTitle>
                                    </VListItem>
                                </VList>
                            </VCardText>
                        </VCard>
                    </VCol>

                    <VCol cols="12" lg="4" class="mb-6">
                        <VCard class="solution-card h-100" elevation="2">
                            <VCardText class="pa-6">
                                <VIcon color="primary" size="48" class="mb-4">mdi-database-search</VIcon>
                                <h4 class="text-h5 font-weight-bold mb-3">Beyond CVE Databases</h4>
                                <p class="text-body-2 mb-4">
                                    Aggregates vulnerability data from {{ VDB_SOURCES }} sources including GitHub Security 
                                    Advisories, vendor bulletins, and language-specific databases.
                                </p>
                                <VList density="compact">
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="success" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            {{ VDB_SOURCES }} vulnerability sources
                                        </VListItemTitle>
                                    </VListItem>
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="success" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            Real-time updates
                                        </VListItemTitle>
                                    </VListItem>
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="success" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            No CPE dependency
                                        </VListItemTitle>
                                    </VListItem>
                                </VList>
                            </VCardText>
                        </VCard>
                    </VCol>

                    <VCol cols="12" lg="4" class="mb-6">
                        <VCard class="solution-card h-100" elevation="2">
                            <VCardText class="pa-6">
                                <VIcon color="primary" size="48" class="mb-4">mdi-brain</VIcon>
                                <h4 class="text-h5 font-weight-bold mb-3">AI-Powered Analysis</h4>
                                <p class="text-body-2 mb-4">
                                    Machine learning processes vulnerability descriptions in real-time, 
                                    eliminating delays from waiting for manual CPE assignments.
                                </p>
                                <VList density="compact">
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="success" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            Instant vulnerability matching
                                        </VListItemTitle>
                                    </VListItem>
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="success" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            85% noise reduction
                                        </VListItemTitle>
                                    </VListItem>
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="success" size="20">mdi-check</VIcon>
                                        </template>
                                        <VListItemTitle class="text-body-2">
                                            Context-aware prioritization
                                        </VListItemTitle>
                                    </VListItem>
                                </VList>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <!-- When Multiple Databases Make Sense -->
        <section class="py-16">
            <VContainer>
                <div class="section-header mb-12">
                    <h2 class="text-h3 font-weight-bold mb-4">
                        When Using Multiple Databases Can Be Beneficial
                    </h2>
                    <p class="text-h6 text-medium-emphasis">
                        While the redundancy of traditional SCA approaches is clear, some organizations 
                        may still benefit from using multiple vulnerability databases alongside SBOM-first solutions.
                    </p>
                </div>

                <VRow>
                    <VCol cols="12" lg="6" class="mb-6">
                        <VCard class="proprietary-db-card h-100" elevation="3">
                            <VCardText class="pa-8">
                                <div class="d-flex align-center mb-4">
                                    <VIcon color="info" size="40" class="me-3">mdi-database-plus</VIcon>
                                    <h3 class="text-h5 font-weight-bold">Proprietary Database Advantages</h3>
                                </div>
                                
                                <p class="text-body-1 mb-4">
                                    Some SCA vendors invest significantly in proprietary vulnerability data that 
                                    goes beyond public sources. If you acknowledge the redundancy outlined in this 
                                    analysis but require multiple databases, using an SCA tool in addition to 
                                    SBOM-first approaches can provide value.
                                </p>
                                
                                <VList density="comfortable">
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VAvatar color="primary" size="32" class="me-3">
                                                <VIcon size="20">mdi-shield-lock</VIcon>
                                            </VAvatar>
                                        </template>
                                        <VListItemTitle class="font-weight-medium">
                                            Snyk Vulnerability Database
                                        </VListItemTitle>
                                        <VListItemSubtitle class="text-wrap">
                                            Benefits from their vulnerability disclosure program where security 
                                            researchers submit findings directly to Snyk before public disclosure
                                        </VListItemSubtitle>
                                    </VListItem>
                                    
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VAvatar color="primary" size="32" class="me-3">
                                                <VIcon size="20">mdi-account-group</VIcon>
                                            </VAvatar>
                                        </template>
                                        <VListItemTitle class="font-weight-medium">
                                            Black Duck Security Research
                                        </VListItemTitle>
                                        <VListItemSubtitle class="text-wrap">
                                            Employs a dedicated review team that enhances the same open data 
                                            everyone gets with manual verification and additional context
                                        </VListItemSubtitle>
                                    </VListItem>
                                </VList>
                            </VCardText>
                        </VCard>
                    </VCol>

                    <VCol cols="12" lg="6" class="mb-6">
                        <VCard class="hybrid-approach-card h-100" elevation="3">
                            <VCardText class="pa-8">
                                <div class="d-flex align-center mb-4">
                                    <VIcon color="success" size="40" class="me-3">mdi-check-decagram</VIcon>
                                    <h3 class="text-h5 font-weight-bold">Hybrid Approach Considerations</h3>
                                </div>
                                
                                <p class="text-body-1 mb-4">
                                    For organizations that choose to maintain both approaches, consider this 
                                    strategic implementation:
                                </p>
                                
                                <VList density="comfortable">
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="success" size="24">mdi-numeric-1-circle</VIcon>
                                        </template>
                                        <VListItemTitle class="font-weight-medium">
                                            SBOM-First as Primary Source
                                        </VListItemTitle>
                                        <VListItemSubtitle class="text-wrap">
                                            Use package manager SBOMs for accurate dependency graphs and 
                                            primary vulnerability detection (95%+ accuracy)
                                        </VListItemSubtitle>
                                    </VListItem>
                                    
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="success" size="24">mdi-numeric-2-circle</VIcon>
                                        </template>
                                        <VListItemTitle class="font-weight-medium">
                                            SCA for Additional Intelligence
                                        </VListItemTitle>
                                        <VListItemSubtitle class="text-wrap">
                                            Layer proprietary vulnerability databases as a supplementary 
                                            source for zero-day and pre-disclosure vulnerabilities
                                        </VListItemSubtitle>
                                    </VListItem>
                                    
                                    <VListItem>
                                        <template v-slot:prepend>
                                            <VIcon color="success" size="24">mdi-numeric-3-circle</VIcon>
                                        </template>
                                        <VListItemTitle class="font-weight-medium">
                                            Deduplicate and Prioritize
                                        </VListItemTitle>
                                        <VListItemSubtitle class="text-wrap">
                                            Use modern platforms to deduplicate findings and prioritize 
                                            based on actual risk, not just vulnerability count
                                        </VListItemSubtitle>
                                    </VListItem>
                                </VList>
                                
                                <VCard class="insight-card info-card mt-4" variant="outlined">
                                    <VCardText class="pa-4">
                                        <div class="d-flex align-start">
                                            <VAvatar color="info" size="40" class="me-3 flex-shrink-0">
                                                <VIcon color="white" size="20">mdi-information</VIcon>
                                            </VAvatar>
                                            <div>
                                                <h6 class="font-weight-bold mb-2 text-info">Important</h6>
                                                <p class="text-body-2 mb-0">
                                                    This hybrid approach only makes sense if the 
                                                    proprietary database provides unique value beyond public sources. Verify 
                                                    this before investing in redundant tooling.
                                                </p>
                                            </div>
                                        </div>
                                    </VCardText>
                                </VCard>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <!-- Conclusion: SBOM-First Evidence -->
        <section class="py-16 bg-success-lighten-5">
            <VContainer>
                <div class="section-header mb-12">
                    <h2 class="text-h3 font-weight-bold mb-4">
                        The Bottom Line: It's Not Training, It's Tool Failure
                    </h2>
                    <p class="text-h6 text-medium-emphasis">
                        Security bypasses aren't a developer education problem, they're a fundamental failure 
                        of SCA tools that provide incomplete, inaccurate data. SBOM-first approaches solve 
                        this with precision and create an audit trail for future threat intelligence.
                    </p>
                </div>

                <VRow class="mb-8">
                    <!-- Core Insight -->
                    <VCol cols="12">
                        <VCard class="conclusion-insight mb-8" elevation="4">
                            <VCardText class="pa-8">
                                <div class="d-flex align-start mb-6">
                                    <VAvatar color="success" size="56" class="me-4 flex-shrink-0">
                                        <VIcon color="white" size="32">mdi-lightbulb-on</VIcon>
                                    </VAvatar>
                                    <div>
                                        <h3 class="text-h4 font-weight-bold mb-3 text-success">The Real Problem</h3>
                                        <p class="text-h6 mb-4">
                                            Package managers aren't the solution, they're neutral. They neither improve nor worsen 
                                            security detection. The failure lies with SCA tools that guess at dependencies instead 
                                            of using accurate Software Bills of Materials (SBOMs).
                                        </p>
                                    </div>
                                </div>

                                <VRow>
                                    <VCol cols="12" md="6">
                                        <div class="comparison-point">
                                            <h5 class="font-weight-bold text-error mb-2">
                                                <VIcon class="me-2" color="error">mdi-close-circle</VIcon>
                                                Traditional SCA Approach
                                            </h5>
                                            <ul class="text-body-2 mb-0">
                                                <li>Reverse-engineer dependencies from artifacts</li>
                                                <li>30-60% accuracy in dependency detection</li>
                                                <li>No historical record of what was actually included</li>
                                                <li>False positives create alert fatigue</li>
                                            </ul>
                                        </div>
                                    </VCol>
                                    <VCol cols="12" md="6">
                                        <div class="comparison-point">
                                            <h5 class="font-weight-bold text-success mb-2">
                                                <VIcon class="me-2" color="success">mdi-check-circle</VIcon>
                                                SBOM-First Approach
                                            </h5>
                                            <ul class="text-body-2 mb-0">
                                                <li>Build-time generation captures exact dependencies</li>
                                                <li>95%+ accuracy with complete component inventory</li>
                                                <li>Creates permanent audit trail of all components</li>
                                                <li>Enables retrospective threat analysis</li>
                                            </ul>
                                        </div>
                                    </VCol>
                                </VRow>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>

                <!-- SBOM as Audit Trail -->
                <VRow class="mb-8">
                    <VCol cols="12" lg="8">
                        <VCard class="audit-trail-explanation" elevation="3">
                            <VCardText class="pa-6">
                                <div class="d-flex align-start mb-4">
                                    <VAvatar color="primary" size="48" class="me-3 flex-shrink-0">
                                        <VIcon color="white" size="24">mdi-file-search</VIcon>
                                    </VAvatar>
                                    <div>
                                        <h4 class="text-h5 font-weight-bold mb-2">SBOM: Your Security Time Machine</h4>
                                        <p class="text-body-1 mb-0">
                                            SBOMs aren't just inventory, they're <strong>evidence</strong>. When new Indicators of 
                                            Compromise (IoCs) or vulnerability signatures emerge, you can look back through your 
                                            SBOM history to identify potential exposures across your entire software estate.
                                        </p>
                                    </div>
                                </div>
                                
                                <VCard class="audit-scenario-enhanced" elevation="2" variant="outlined">
                                    <VCardText class="pa-5">
                                        <div class="d-flex align-center mb-3">
                                            <VAvatar size="32" color="primary" variant="tonal" class="me-3">
                                                <VIcon size="18">mdi-alert-circle-outline</VIcon>
                                            </VAvatar>
                                            <h6 class="font-weight-bold text-primary mb-0">
                                                Real-World Scenario: The SCA Detection Gap
                                            </h6>
                                        </div>
                                        
                                        <div class="scenario-timeline">
                                            <div class="timeline-item mb-3">
                                                <VChip color="info" size="small" variant="flat" class="me-2">Today</VChip>
                                                <span class="timeline-text">Your application uses library X version 2.1.4</span>
                                            </div>
                                            <div class="timeline-item mb-3">
                                                <VChip color="warning" size="small" variant="flat" class="me-2">6 Months Later</VChip>
                                                <span class="timeline-text">Security researchers discover that library X 
                                                    versions 2.1.0-2.1.5 contained a supply chain backdoor</span>
                                            </div>
                                            <div class="timeline-item">
                                                <VChip color="success" size="small" variant="flat" class="me-2">With SBOM</VChip>
                                                <span class="timeline-text">You instantly know which applications, 
                                                    deployments, and timeframes were affected. <strong>Without it? You're flying blind.</strong></span>
                                            </div>
                                        </div>
                                    </VCardText>
                                </VCard>
                            </VCardText>
                        </VCard>
                    </VCol>
                    <VCol cols="12" lg="4">
                        <VCard class="vulnetix-advantage" elevation="3">
                            <VCardText class="pa-6 text-center">
                                <VIcon color="success" size="64" class="mb-4">mdi-shield-check</VIcon>
                                <h4 class="text-h5 font-weight-bold mb-3 text-success">Vulnesis + SBOM</h4>
                                <p class="text-body-2 mb-4">
                                    Not just threat detection, <strong>threat evidence</strong>. Complete visibility 
                                    into what you had, when you had it, and what it means for your security posture.
                                </p>
                                <VChip color="success" variant="flat" class="ma-1">Accurate Detection</VChip>
                                <VChip color="primary" variant="flat" class="ma-1">Historical Analysis</VChip>
                                <VChip color="secondary" variant="flat" class="ma-1">Evidence Trail</VChip>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>

                <!-- Final Message -->
                <VCard class="final-message" elevation="4">
                    <VCardText class="pa-8 text-center">
                        <VIcon color="success" size="48" class="mb-4">mdi-target</VIcon>
                        <h3 class="text-h4 font-weight-bold mb-4">Stop Guessing. Start Knowing.</h3>
                        <p class="text-h6 text-medium-emphasis mb-6 mx-auto" style="max-width: 600px;">
                            Traditional SCA tools fail because they guess at your dependencies. 
                            Vulnesis succeeds because it knows your dependencies through accurate SBOMs 
                            and maintains the evidence you need for comprehensive security analysis.
                        </p>
                        <div class="action-stats d-flex justify-center flex-wrap gap-4">
                            <div class="stat-highlight">
                                <div class="text-h4 font-weight-bold text-success">100%</div>
                                <div class="text-body-2">SBOM Accuracy</div>
                            </div>
                            <div class="stat-highlight">
                                <div class="text-h4 font-weight-bold text-primary">100%</div>
                                <div class="text-body-2">Audit Trail Coverage</div>
                            </div>
                            <div class="stat-highlight">
                                <div class="text-h4 font-weight-bold text-secondary">0</div>
                                <div class="text-body-2">Guesswork Required</div>
                            </div>
                        </div>
                    </VCardText>
                </VCard>
            </VContainer>
        </section>

        <!-- Research Data Visualized -->
        <section class="py-16">
            <VContainer>
                <div class="section-header mb-12">
                    <h2 class="text-h3 font-weight-bold mb-4">
                        Research Data Visualized
                    </h2>
                    <p class="text-h6 text-medium-emphasis">
                        The following charts are based on the data from the references cited in this analysis.
                    </p>
                </div>

                <VRow>
                    <VCol cols="12">
                        <VCard class="mb-8" elevation="2">
                            <VCardText class="pa-4">
                                <GChart
                                    :type="chartData.ecosystemVulnerabilities.type"
                                    :data="chartData.ecosystemVulnerabilities.data"
                                    :options="chartData.ecosystemVulnerabilities.options"
                                />
                            </VCardText>
                        </VCard>
                    </VCol>
                    <VCol cols="12">
                        <VCard class="mb-8" elevation="2">
                            <VCardText class="pa-4">
                                <GChart
                                    :type="chartData.maliciousPackages.type"
                                    :data="chartData.maliciousPackages.data"
                                    :options="chartData.maliciousPackages.options"
                                />
                            </VCardText>
                        </VCard>
                    </VCol>
                    <VCol cols="12">
                        <VCard elevation="2">
                            <VCardText class="pa-4">
                                <GChart
                                    :type="chartData.timeToFix.type"
                                    :data="chartData.timeToFix.data"
                                    :options="chartData.timeToFix.options"
                                />
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <!-- References Section -->
        <section class="references-section py-16">
            <VContainer>
                <h2 class="text-h4 font-weight-bold mb-6">References</h2>
                <VCard elevation="2">
                    <VCardText class="pa-6">
                        <ol class="references-list">
                            <li class="reference-item" id="ref-1">
                                Akhavani, S. A., Ousat, B., & Kharraz, A. (2024). 
                                "Open Source, Open Threats? Investigating Security Challenges in Open-Source Software." 
                                <em>arXiv preprint arXiv:2506.12995</em>. 
                                <a href="https://arxiv.org/html/2506.12995v1" target="_blank" rel="noopener noreferrer">
                                    https://arxiv.org/html/2506.12995v1
                                </a>
                            </li>
                            <li class="reference-item" id="ref-2">
                                Sigstore Project. (2024). 
                                "Sigstore: A New Standard for Signing, Verifying and Protecting Software." 
                                <a href="https://docs.sigstore.dev/" target="_blank" rel="noopener noreferrer">
                                    https://docs.sigstore.dev/
                                </a>

                            </li>
                            <li class="reference-item" id="ref-3">
                                Orca Security. (2023). 
                                "Dependency Confusion Supply Chain Attacks: 49% of Organizations Are Vulnerable." 
                                <a href="https://orca.security/resources/blog/dependency-confusion-supply-chain-attacks/" target="_blank" rel="noopener noreferrer">
                                    https://orca.security/resources/blog/dependency-confusion-supply-chain-attacks/
                                </a>
                            </li>
                            <li class="reference-item" id="ref-4">
                                Chainguard. (2023). 
                                "Not All SBOMs Are Created Equal." 
                                <a href="https://www.chainguard.dev/unchained/not-all-sboms-are-created-equal" target="_blank" rel="noopener noreferrer">
                                    https://www.chainguard.dev/unchained/not-all-sboms-are-created-equal
                                </a>
                            </li>
                            <li class="reference-item" id="ref-5">
                                ActiveState. (2024). 
                                "Software Composition Analysis (SCA) Tools Compared." 
                                <a href="https://www.activestate.com/blog/software-composition-analysis-sca-tools-compared/" target="_blank" rel="noopener noreferrer">
                                    https://www.activestate.com/blog/software-composition-analysis-sca-tools-compared/
                                </a>
                            </li>
                            <li class="reference-item" id="ref-6">
                                Bartsch, S., Reussner, R., Mazkatli, M., & Koziolek, A. (2024). 
                                "On the Security Blind Spots of Software Composition Analysis." 
                                <em>Proceedings of the 2024 Workshop on Software Supply Chain Offensive Research and Ecosystem Defenses</em>. 
                                <a href="https://dl.acm.org/doi/10.1145/3689944.3696165" target="_blank" rel="noopener noreferrer">
                                    https://dl.acm.org/doi/10.1145/3689944.3696165
                                </a>
                            </li>
                            <li class="reference-item" id="ref-7">
                                Snyk. (2023). 
                                "State of Open Source Security 2023 Report." 
                                <a href="https://snyk.io/reports/open-source-security/" target="_blank" rel="noopener noreferrer">
                                    https://snyk.io/reports/open-source-security/
                                </a>
                            </li>
                            <li class="reference-item" id="ref-8">
                                SLSA (Supply Chain Levels for Software Artifacts). (2024). 
                                "Threats and Mitigations in the Software Supply Chain." 
                                <a href="https://slsa.dev/spec/v1.0/threats-overview" target="_blank" rel="noopener noreferrer">
                                    https://slsa.dev/spec/v1.0/threats-overview
                                </a>
                            </li>
                            <li class="reference-item" id="ref-9">
                                Cybersecurity Ventures. (2024). 
                                "Software Supply Chain Attacks To Cost The World $60 Billion By 2025." 
                                <a href="https://cybersecurityventures.com/software-supply-chain-attacks-to-cost-the-world-60-billion-by-2025/" target="_blank" rel="noopener noreferrer">
                                    https://cybersecurityventures.com/software-supply-chain-attacks-to-cost-the-world-60-billion-by-2025/
                                </a>
                            </li>
                            <li class="reference-item" id="ref-10">
                                ReversingLabs. (2024). 
                                "The State of Software Supply Chain Security 2024: Key Takeaways." 
                                <a href="https://www.reversinglabs.com/blog/the-state-of-software-supply-chain-security-2024-key-takeaways" target="_blank" rel="noopener noreferrer">
                                    https://www.reversinglabs.com/blog/the-state-of-software-supply-chain-security-2024-key-takeaways
                                </a>
                            </li>
                            <li class="reference-item" id="ref-11">
                                Trail of Bits. (2024). 
                                "Securing the software supply chain with the SLSA framework." 
                                <a href="https://blog.trailofbits.com/2024/10/01/securing-the-software-supply-chain-with-the-slsa-framework/" target="_blank" rel="noopener noreferrer">
                                    https://blog.trailofbits.com/2024/10/01/securing-the-software-supply-chain-with-the-slsa-framework/
                                </a>
                            </li>
                            <li class="reference-item" id="ref-12">
                                CycloneDX Community. (2024). 
                                "CycloneDX Specification Overview - Version 1.6." 
                                <a href="https://cyclonedx.org/specification/overview/" target="_blank" rel="noopener noreferrer">
                                    https://cyclonedx.org/specification/overview/
                                </a>
                            </li>
                            <li class="reference-item" id="ref-13">
                                Corinium. (2023). 
                                "Australian Government Report 2023: Vulnerability Management Practices." 
                                <em>Cybersecurity Industry Report</em>.
                            </li>
                        </ol>
                    </VCardText>
                </VCard>
            </VContainer>
        </section>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

// Import product page styles
@use '@styles/_product-pages.scss';

// Hero Section
.hero-section {
    background: linear-gradient(135deg, 
        var(--vx-white) 0%,
        color-mix(in srgb, var(--vx-coral) 2%, transparent) 100%);
    padding: 80px 0;
    
    .hero-content {
        opacity: 0;
        transform: translateY(30px);
        transition: all 0.8s ease-out;
        
        &.animate-in {
            opacity: 1;
            transform: translateY(0);
        }
    }
    
    .hero-title {
        font-size: clamp(2rem, 4vw, 3.5rem);
        font-weight: 800;
        line-height: 1.2;
        color: var(--vx-ink);
    }
    
    .hero-subtitle {
        font-size: 1.25rem;
        line-height: 1.6;
        color: mk.ink(80%);
        max-width: 800px;
    }
    
    .key-stats {
        .stat-card-redesign {
            border-radius: 16px;
            border: 2px solid color-mix(in srgb, var(--vx-mint-strong) 10%, transparent);
            background: linear-gradient(135deg, 
                var(--vx-white) 0%,
                color-mix(in srgb, var(--vx-mint-strong) 2%, transparent) 100%);
            transition: all 0.4s ease;
            overflow: hidden;
            
            &:hover {
                transform: translateY(-8px);
                border-color: color-mix(in srgb, var(--vx-mint-strong) 30%, transparent);
                box-shadow: 0 16px 40px color-mix(in srgb, var(--vx-mint-strong) 12%, transparent);
                
                .stat-circle {
                    transform: scale(1.05);
                    background: linear-gradient(135deg, 
                        var(--vx-coral) 0%, 
                        color-mix(in srgb, var(--vx-coral) 80%, transparent) 100%);
                }
            }
            
            .stat-header {
                padding: 24px 24px 16px;
                background: linear-gradient(135deg, 
                    color-mix(in srgb, var(--vx-mint-strong) 5%, transparent) 0%, 
                    color-mix(in srgb, var(--vx-mint-strong) 2%, transparent) 100%);
                display: flex;
                align-items: center;
                justify-content: center;
                
                .stat-visual {
                    display: flex;
                    justify-content: center;
                    
                    .stat-circle {
                        width: 120px;
                        height: 120px;
                        border-radius: 50%;
                        background: linear-gradient(135deg, 
                            color-mix(in srgb, var(--vx-coral) 10%, transparent) 0%, 
                            color-mix(in srgb, var(--vx-coral) 5%, transparent) 100%);
                        border: 3px solid color-mix(in srgb, var(--vx-coral) 20%, transparent);
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        transition: all 0.4s ease;
                        
                        .stat-number {
                            font-size: 2.5rem;
                            font-weight: 800;
                            color: color-mix(in srgb, var(--vx-coral) 60%, var(--vx-ink));
                            line-height: 1;
                        }
                        
                        .stat-suffix {
                            font-size: 1rem;
                            font-weight: 600;
                            color: color-mix(in srgb, var(--vx-coral) 80%, transparent);
                            margin-top: -4px;
                        }
                    }
                }
            }
            
            .stat-content {
                padding: 20px 24px 24px;
                text-align: center;
                background: var(--vx-white);
                min-height: 88px; /* Ensures space for 2 lines of text */
                display: flex;
                align-items: center;
                justify-content: center;
                
                .stat-description {
                    font-size: 1.1rem;
                    font-weight: 600;
                    color: var(--vx-ink);
                    line-height: 1.4;
                    margin: 0;
                }
            }
        }
    }
}

// Section Headers
.section-header {
    max-width: 800px;
    
    h2 {
        color: var(--vx-ink);
    }
}

// Research Cards
.research-card {
    border-radius: 12px;
    transition: all 0.3s ease;
    
    &:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 24px rgba(0,0,0,0.1);
    }
}

// Coverage Visual - Iceberg
.coverage-visual {
    .iceberg-visualization {
        position: relative;
        max-width: 300px;
        margin: 0 auto;
        
        .iceberg-tip {
            background: linear-gradient(135deg, color-mix(in srgb, var(--vx-cyan) 8%, var(--vx-white)), color-mix(in srgb, var(--vx-cyan) 22%, var(--vx-white)));
            border: 2px solid var(--vx-cyan-strong);
            border-radius: 50px 50px 0 0;
            padding: 16px;
            text-align: center;
            position: relative;
            z-index: 2;
            
            .tip-percentage {
                display: block;
                font-size: 2rem;
                font-weight: 800;
                color: var(--vx-cyan-strong);
                line-height: 1;
            }
            
            .tip-label {
                display: block;
                font-size: 0.875rem;
                color: var(--vx-cyan-strong);
                font-weight: 600;
            }
        }
        
        .iceberg-body {
            background: linear-gradient(135deg, color-mix(in srgb, var(--vx-coral) 8%, var(--vx-white)), color-mix(in srgb, var(--vx-coral) 22%, var(--vx-white)));
            border: 2px solid var(--vx-coral);
            border-top: none;
            border-radius: 0 0 150px 150px;
            padding: 40px 16px 60px;
            text-align: center;
            margin-top: -2px;
            
            .body-percentage {
                display: block;
                font-size: 3rem;
                font-weight: 800;
                color: color-mix(in srgb, var(--vx-coral) 60%, var(--vx-ink));
                line-height: 1;
                margin-top: 20px;
            }
            
            .body-label {
                display: block;
                font-size: 1rem;
                color: color-mix(in srgb, var(--vx-coral) 60%, var(--vx-ink));
                font-weight: 600;
                margin-top: 8px;
            }
        }
    }
}

// Growth Chart Visual
.growth-chart-visual {
    .growth-comparison {
        .growth-bar {
            margin-bottom: 20px;
            
            .bar-fill {
                position: relative;
                height: 40px;
                border-radius: 8px;
                display: flex;
                align-items: center;
                justify-content: flex-end;
                padding-right: 12px;
                transition: width 0.6s ease;
                
                .bar-label {
                    color: white;
                    font-weight: 700;
                    font-size: 1rem;
                }
            }
            
            .bar-title {
                display: block;
                margin-top: 4px;
                font-size: 0.875rem;
                color: var(--vx-fg-muted);
            }
            
            &.vulnerable-growth .bar-fill {
                background: linear-gradient(90deg, 
                    var(--vx-coral) 0%, 
                    color-mix(in srgb, var(--vx-coral) 80%, transparent) 100%);
            }
            
            &.total-growth .bar-fill {
                background: linear-gradient(90deg, 
                    var(--vx-cyan-strong) 0%, 
                    color-mix(in srgb, var(--vx-cyan-strong) 80%, transparent) 100%);
            }
        }
    }
    
    .ecosystem-stats {
        .stat-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 8px;
            
            .stat-label {
                font-size: 0.875rem;
                color: var(--vx-fg-muted);
            }
        }
    }
}

// Enhanced Dependency Comparison
.dependency-comparison-redesign {
    .approach-battle-enhanced {
        position: relative;
        padding: 2rem 0;
        
        &::before {
            content: '';
            position: absolute;
            top: 0;
            left: 50%;
            transform: translateX(-50%);
            width: 2px;
            height: 100%;
            background: linear-gradient(180deg, 
                transparent 0%, 
                color-mix(in srgb, var(--vx-mint-strong) 20%, transparent) 20%, 
                color-mix(in srgb, var(--vx-mint-strong) 40%, transparent) 50%, 
                color-mix(in srgb, var(--vx-mint-strong) 20%, transparent) 80%, 
                transparent 100%);
            z-index: 0;
        }
    }
    
    .approach-card-enhanced {
        border-radius: 20px;
        overflow: hidden;
        transition: all 0.4s ease;
        border: 2px solid transparent;
        background: linear-gradient(135deg, 
            var(--vx-white) 0%, 
            color-mix(in srgb, var(--vx-white) 95%, transparent) 100%);
        
        &:hover {
            transform: translateY(-8px) scale(1.02);
            box-shadow: 0 20px 60px rgba(0,0,0,0.15);
        }
        
        &.sca-approach:hover {
            border-color: mk.mint(30%);
            box-shadow: 0 20px 60px mk.mint(20%);
        }
        
        &.pm-approach:hover {
            border-color: color-mix(in srgb, var(--vx-mint-strong) 30%, transparent);
            box-shadow: 0 20px 60px color-mix(in srgb, var(--vx-mint-strong) 20%, transparent);
        }
    }
    
    .card-header-enhanced {
        position: relative;
        text-align: center;
        padding: 3rem 2rem 2rem;
        overflow: hidden;
        
        .header-backdrop {
            position: absolute;
            top: -50%;
            left: -50%;
            width: 200%;
            height: 200%;
            opacity: 0.1;
            background: radial-gradient(circle, currentColor 0%, transparent 70%);
            animation: float 6s ease-in-out infinite;
        }
        
        .header-content {
            position: relative;
            z-index: 2;
        }
        
        &.secondary-gradient-enhanced {
            background: linear-gradient(135deg, 
                var(--vx-mint) 0%, 
                mk.mint(90%) 50%,
                mk.mint(80%) 100%);
        }
        
        &.primary-gradient-enhanced {
            background: linear-gradient(135deg, 
                mk.$mint-on-light 0%, 
                color-mix(in srgb, var(--vx-mint-strong) 90%, transparent) 50%,
                color-mix(in srgb, var(--vx-mint-strong) 80%, transparent) 100%);
        }
    }
    
    .approach-content-enhanced {
        background: linear-gradient(180deg, 
            var(--vx-white) 0%, 
            color-mix(in srgb, var(--vx-white) 98%, transparent) 100%);
    }
    
    .process-flow-enhanced {
        .flow-step-enhanced {
            display: flex;
            align-items: flex-start;
            margin-bottom: 1.5rem;
            padding: 1rem;
            border-radius: 12px;
            background: color-mix(in srgb, var(--vx-cream) 30%, transparent);
            transition: all 0.3s ease;
            position: relative;
            
            &:hover {
                background: color-mix(in srgb, var(--vx-cream) 50%, transparent);
                transform: translateX(4px);
            }
            
            &:last-child {
                margin-bottom: 0;
            }
        }
        
        .step-indicator {
            position: relative;
            margin-right: 1rem;
            
            .step-number-enhanced {
                width: 40px;
                height: 40px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-weight: 800;
                color: white;
                font-size: 1rem;
                box-shadow: 0 4px 12px rgba(0,0,0,0.2);
                position: relative;
                z-index: 2;
            }
            
            .step-connector {
                position: absolute;
                top: 40px;
                left: 50%;
                transform: translateX(-50%);
                width: 2px;
                height: 20px;
                background: linear-gradient(180deg, 
                    color-mix(in srgb, var(--vx-mint-strong) 30%, transparent) 0%, 
                    color-mix(in srgb, var(--vx-mint-strong) 10%, transparent) 100%);
            }
        }
        
        .step-content-enhanced {
            flex: 1;
            
            .step-header {
                display: flex;
                align-items: center;
                margin-bottom: 0.5rem;
            }
            
            .step-title-enhanced {
                font-weight: 700;
                font-size: 1rem;
                color: var(--vx-ink);
            }
            
            .step-description-enhanced {
                font-size: 0.875rem;
                color: mk.ink(75%);
                line-height: 1.5;
            }
        }
    }
    
    .outcome-badge-enhanced {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 1rem 1.5rem;
        border-radius: 16px;
        font-weight: 600;
        font-size: 0.875rem;
        text-align: center;
        position: relative;
        overflow: hidden;
        
        &::before {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, 
                transparent 0%, 
                rgba(255,255,255,0.2) 50%, 
                transparent 100%);
            transition: left 0.5s ease;
        }
        
        &:hover::before {
            left: 100%;
        }
        
        .outcome-text {
            margin-right: 0.5rem;
        }
        
        &.secondary-outcome-enhanced {
            background: linear-gradient(135deg, 
                mk.mint(15%) 0%, 
                mk.mint(10%) 100%);
            color: mk.$mint-on-light;
            border: 2px solid mk.mint(30%);
        }
        
        &.primary-outcome-enhanced {
            background: linear-gradient(135deg, 
                color-mix(in srgb, var(--vx-mint-strong) 15%, transparent) 0%, 
                color-mix(in srgb, var(--vx-mint-strong) 10%, transparent) 100%);
            color: mk.$mint-on-light;
            border: 2px solid color-mix(in srgb, var(--vx-mint-strong) 30%, transparent);
        }
    }
    
    .vs-divider-enhanced {
        position: relative;
        height: 300px;
        display: flex;
        align-items: center;
        justify-content: center;
        
        .vs-glow-effect {
            position: absolute;
            width: 150px;
            height: 150px;
            border-radius: 50%;
            background: radial-gradient(circle, 
                color-mix(in srgb, var(--vx-mint-strong) 10%, transparent) 0%, 
                mk.mint(5%) 50%,
                transparent 100%);
            animation: pulse 4s ease-in-out infinite;
        }
        
        .vs-circle-enhanced {
            width: 100px;
            height: 100px;
            border-radius: 50%;
            background: linear-gradient(135deg, 
                mk.$mint-on-light 0%, 
                color-mix(in srgb, var(--vx-mint-strong) 90%, transparent) 50%,
                var(--vx-mint) 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
            z-index: 3;
            overflow: hidden;
            
            .vs-inner-circle {
                text-align: center;
                position: relative;
                z-index: 2;
            }
            
            .vs-ring {
                position: absolute;
                width: 120px;
                height: 120px;
                border: 3px solid rgba(255,255,255,0.3);
                border-radius: 50%;
                animation: rotate 8s linear infinite;
            }
        }
        
        .vs-text-enhanced {
            color: white;
            font-weight: 900;
            font-size: 1.5rem;
            letter-spacing: 2px;
            text-shadow: 0 2px 4px rgba(0,0,0,0.3);
        }
        
        .vs-subtitle {
            color: rgba(255,255,255,0.9);
            font-size: 0.6rem;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin-top: 2px;
        }
        
        .vs-line-enhanced {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 3px;
            height: 100%;
            background: linear-gradient(180deg, 
                transparent 0%, 
                color-mix(in srgb, var(--vx-mint-strong) 40%, transparent) 10%, 
                color-mix(in srgb, var(--vx-mint-strong) 60%, transparent) 30%, 
                mk.mint(60%) 70%, 
                mk.mint(40%) 90%, 
                transparent 100%);
            z-index: 1;
        }
        
        .vs-particles {
            position: absolute;
            width: 100%;
            height: 100%;
            
            .particle {
                position: absolute;
                width: 4px;
                height: 4px;
                border-radius: 50%;
                background: color-mix(in srgb, var(--vx-mint-strong) 60%, transparent);
                
                &.particle-1 {
                    top: 20%;
                    left: 30%;
                    animation: float 3s ease-in-out infinite;
                }
                
                &.particle-2 {
                    top: 70%;
                    right: 25%;
                    animation: float 4s ease-in-out infinite 1s;
                    background: mk.mint(60%);
                }
                
                &.particle-3 {
                    top: 40%;
                    left: 20%;
                    animation: float 3.5s ease-in-out infinite 0.5s;
                }
                
                &.particle-4 {
                    bottom: 25%;
                    right: 35%;
                    animation: float 2.5s ease-in-out infinite 1.5s;
                    background: mk.mint(60%);
                }
            }
        }
    }
    
    // Enhanced scenario styling
    .audit-scenario-enhanced {
        border-left: 4px solid mk.$mint-on-light;
        background: linear-gradient(135deg, 
            color-mix(in srgb, var(--vx-mint-strong) 2%, transparent) 0%, 
            var(--vx-white) 100%);
        
        .scenario-timeline {
            .timeline-item {
                display: flex;
                align-items: flex-start;
                
                .timeline-text {
                    flex: 1;
                    line-height: 1.6;
                    color: var(--vx-ink);
                }
            }
        }
    }
    
    .approach-battle {
        .approach-card {
            border-radius: 16px;
            overflow: hidden;
            transition: all 0.3s ease;
            
            &:hover {
                transform: translateY(-4px);
                box-shadow: 0 12px 32px rgba(0,0,0,0.15);
            }
            
            .card-header {
                text-align: center;
                padding: 32px 24px;
                position: relative;
                
                &.secondary-gradient {
                    background: linear-gradient(135deg, 
                        var(--vx-mint) 0%, 
                        mk.mint(80%) 100%);
                }
                
                &.primary-gradient {
                    background: linear-gradient(135deg, 
                        mk.$mint-on-light 0%, 
                        color-mix(in srgb, var(--vx-mint-strong) 80%, transparent) 100%);
                }
            }
            
            .approach-content {
                .process-flow {
                    .flow-step {
                        display: flex;
                        align-items: center;
                        gap: 16px;
                        margin-bottom: 20px;
                        padding: 16px;
                        background: color-mix(in srgb, var(--vx-white) 50%, transparent);
                        border-radius: 12px;
                        transition: all 0.2s ease;
                        
                        &:hover {
                            background: color-mix(in srgb, var(--vx-white) 80%, transparent);
                            transform: translateX(4px);
                        }
                        
                        .step-number {
                            width: 32px;
                            height: 32px;
                            border-radius: 50%;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            font-weight: 700;
                            color: white;
                            flex-shrink: 0;
                            
                            &.secondary-bg {
                                background: var(--vx-mint);
                            }
                            
                            &.primary-bg {
                                background: mk.$mint-on-light;
                            }
                        }
                        
                        .step-content {
                            flex: 1;
                            
                            .step-title {
                                font-weight: 600;
                                font-size: 1rem;
                                color: var(--vx-ink);
                                margin-bottom: 4px;
                            }
                            
                            .step-description {
                                font-size: 0.875rem;
                                color: var(--vx-fg-muted);
                                line-height: 1.4;
                            }
                        }
                        
                        .step-icon {
                            flex-shrink: 0;
                        }
                    }
                }
                
                .outcome-badge {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 12px 20px;
                    border-radius: 24px;
                    font-weight: 600;
                    font-size: 0.875rem;
                    
                    &.secondary-outcome {
                        background: mk.mint(10%);
                        color: mk.$mint-on-light;
                        border: 2px solid mk.mint(30%);
                    }
                    
                    &.primary-outcome {
                        background: color-mix(in srgb, var(--vx-mint-strong) 10%, transparent);
                        color: mk.$mint-on-light;
                        border: 2px solid color-mix(in srgb, var(--vx-mint-strong) 30%, transparent);
                    }
                }
            }
        }
    }
    
    .vs-divider {
        position: relative;
        height: 200px;
        display: flex;
        align-items: center;
        justify-content: center;
        
        .vs-circle {
            width: 80px;
            height: 80px;
            border-radius: 50%;
            background: linear-gradient(135deg, 
                mk.$mint-on-light 0%, 
                var(--vx-mint) 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 8px 24px color-mix(in srgb, var(--vx-mint-strong) 30%, transparent);
            z-index: 2;
            position: relative;
            
            .vs-text {
                color: white;
                font-weight: 800;
                font-size: 1.5rem;
            }
        }
        
        .vs-line {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 2px;
            height: 100%;
            background: linear-gradient(180deg, 
                transparent 0%, 
                color-mix(in srgb, var(--vx-mint-strong) 30%, transparent) 20%, 
                color-mix(in srgb, var(--vx-mint-strong) 30%, transparent) 80%, 
                transparent 100%);
            z-index: 1;
        }
    }
    
    .differences-summary {
        border-radius: 16px;
        background: linear-gradient(135deg, 
            var(--vx-white) 0%, 
            color-mix(in srgb, var(--vx-mint-strong) 2%, transparent) 100%);
        
        .difference-point {
            text-align: center;
            padding: 24px;
            
            &.secondary-theme {
                border-left: 4px solid var(--vx-mint);
                background: mk.mint(2%);
            }
            
            &.primary-theme {
                border-left: 4px solid mk.$mint-on-light;
                background: color-mix(in srgb, var(--vx-mint-strong) 2%, transparent);
            }
            
            h6 {
                color: var(--vx-ink);
            }
        }
    }
}

// SBOM Accuracy Visual
.sbom-accuracy-visual {
    .winner-card {
        border: 2px solid var(--vx-mint-light);
        background: linear-gradient(135deg, 
            color-mix(in srgb, var(--vx-mint-light) 5%, transparent), 
            color-mix(in srgb, var(--vx-mint-light) 2%, transparent));
        
        .accuracy-display {
            text-align: center;
            
            .accuracy-number {
                font-size: 2.5rem;
                font-weight: 800;
                line-height: 1;
            }
            
            .accuracy-label {
                font-size: 0.875rem;
                font-weight: 600;
                color: var(--vx-fg-muted);
            }
        }
    }
    
    .traditional-tools {
        .tool-accuracy-card {
            transition: all 0.3s ease;
            
            &:hover {
                transform: translateY(-4px);
                box-shadow: 0 8px 24px color-mix(in srgb, var(--vx-coral) 15%, transparent);
            }
            
            .tool-name {
                color: var(--vx-ink);
                font-size: 0.875rem;
            }
            
            .accuracy-circle {
                display: flex;
                justify-content: center;
            }
        }
    }
}

// Solution Cards
.solution-card {
    border-radius: 12px;
    transition: all 0.3s ease;
    height: 100%;
    
    &:hover {
        transform: translateY(-8px);
        box-shadow: 0 12px 32px color-mix(in srgb, var(--vx-mint-strong) 15%, transparent);
    }
    
    .v-icon {
        display: block;
    }
}

// Proprietary Database Cards
.proprietary-db-card,
.hybrid-approach-card {
    border-radius: 12px;
    transition: all 0.3s ease;
    
    &:hover {
        transform: translateY(-4px);
        box-shadow: 0 12px 32px rgba(0,0,0,0.1);
    }
    
    .v-list-item-subtitle {
        white-space: normal;
        line-height: 1.5;
        margin-top: 4px;
    }
}

// Metric Cards
.metric-card {
    border-radius: 12px;
    background: white;
    transition: all 0.3s ease;
    
    &:hover {
        transform: scale(1.05);
        box-shadow: 0 16px 48px rgba(0,0,0,0.15);
    }
}

// Insight Cards (replacing VAlert elements)
.insight-card {
    border-radius: 12px;
    transition: all 0.3s ease;
    
    &:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 24px rgba(0,0,0,0.1);
    }
    
    &.info-card {
        border-left: 4px solid var(--vx-cyan-strong);
        background: linear-gradient(135deg, 
            color-mix(in srgb, var(--vx-cyan-strong) 3%, transparent) 0%, 
            color-mix(in srgb, var(--vx-cyan-strong) 1%, transparent) 100%);
    }
    
    &.warning-card {
        border-left: 4px solid var(--vx-sand-amber);
        background: linear-gradient(135deg, 
            color-mix(in srgb, var(--vx-sand-amber) 3%, transparent) 0%, 
            color-mix(in srgb, var(--vx-sand-amber) 1%, transparent) 100%);
    }
    
    &.success-card {
        border-left: 4px solid var(--vx-mint-light);
        background: linear-gradient(135deg, 
            color-mix(in srgb, var(--vx-mint-light) 3%, transparent) 0%, 
            color-mix(in srgb, var(--vx-mint-light) 1%, transparent) 100%);
    }
}

.bottom-line-card {
    border-radius: 16px;
    border: 2px solid var(--vx-coral);
    background: linear-gradient(135deg, 
        color-mix(in srgb, var(--vx-coral) 5%, transparent) 0%, 
        color-mix(in srgb, var(--vx-coral) 2%, transparent) 100%);
    transition: all 0.3s ease;
    
    &:hover {
        transform: translateY(-4px);
        box-shadow: 0 12px 32px color-mix(in srgb, var(--vx-coral) 20%, transparent);
    }
}

// Citation Links
sup a {
    color: mk.$mint-on-light;
    text-decoration: none;
    font-weight: 600;
    
    &:hover {
        text-decoration: underline;
        color: mk.$mint-on-light;
    }
}

// Methodology Insight Card
.methodology-insight {
    border-left: 4px solid var(--vx-sand-amber);
    background: linear-gradient(135deg, 
        color-mix(in srgb, var(--vx-sand-amber) 3%, transparent) 0%, 
        color-mix(in srgb, var(--vx-sand-amber) 1%, transparent) 100%);
    transition: all 0.3s ease;
    
    &:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 24px color-mix(in srgb, var(--vx-sand-amber) 10%, transparent);
    }
}

// References Section
.references-section {
    background: var(--vx-white);
    
    .references-list {
        margin: 0;
        padding-left: 24px;
        
        .reference-item {
            margin-bottom: 16px;
            line-height: 1.8;
            color: mk.ink(87%);
            scroll-margin-top: 80px; /* Offset for fixed headers when linking */
            
            &:last-child {
                margin-bottom: 0;
            }
            
            &:target {
                background: color-mix(in srgb, var(--vx-mint-strong) 10%, transparent);
                padding: 8px;
                border-radius: 8px;
                transition: background-color 0.3s ease;
            }
            
            a {
                color: mk.$mint-on-light;
                text-decoration: none;
                word-break: break-word;
                
                &:hover {
                    text-decoration: underline;
                }
            }
            
            em {
                color: var(--vx-fg-muted);
            }
        }
    }
}

// Signature Section Styling
.threat-stat-card {
    border-radius: 12px;
    transition: all 0.3s ease;
    
    &:hover {
        transform: translateY(-4px);
        box-shadow: 0 12px 32px rgba(0,0,0,0.15);
    }
}

.problem-analysis {
    border-radius: 16px;
    background: linear-gradient(135deg, 
        var(--vx-white) 0%, 
        color-mix(in srgb, var(--vx-coral) 2%, transparent) 100%);
    
    .bypass-example, .secure-example {
        .code-example {
            background: color-mix(in srgb, var(--vx-cream) 30%, transparent);
            padding: 16px;
            border-radius: 8px;
            font-family: mk.$mono;
            font-size: 0.875rem;
            line-height: 1.6;
            
            .code-line {
                margin-bottom: 4px;
                
                &:last-child {
                    margin-bottom: 0;
                }
            }
        }
    }
}

.industry-problems {
    border-radius: 12px;
    
    .problem-card {
        text-align: center;
        padding: 20px;
        height: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        
        h5 {
            color: var(--vx-ink);
            margin-bottom: 12px;
        }
        
        p {
            color: var(--vx-fg-muted);
            flex-grow: 1;
            display: flex;
            align-items: center;
        }
    }
}

.modern-solutions {
    border-radius: 12px;
    
    .solution-framework {
        border-radius: 12px;
        transition: all 0.3s ease;
        
        &:hover {
            transform: translateY(-4px);
            box-shadow: 0 8px 24px color-mix(in srgb, var(--vx-mint-strong) 12%, transparent);
        }
        
        .v-icon {
            display: block;
        }
    }
    
    .call-to-action {
        border-left: 4px solid var(--vx-mint-light);
        background: linear-gradient(135deg, 
            color-mix(in srgb, var(--vx-mint-light) 3%, transparent) 0%, 
            color-mix(in srgb, var(--vx-mint-light) 1%, transparent) 100%);
    }
}

// Vulnerability Paradox Section
.paradox-stat-card {
    border-radius: 12px;
    transition: all 0.3s ease;
    
    &:hover {
        transform: translateY(-4px);
        box-shadow: 0 12px 32px rgba(0,0,0,0.15);
    }
}

.core-problem {
    border-radius: 16px;
    background: linear-gradient(135deg, 
        var(--vx-white) 0%, 
        color-mix(in srgb, var(--vx-sand-amber) 2%, transparent) 100%);
    border-left: 4px solid var(--vx-sand-amber);
}

.shocking-reality {
    border-radius: 16px;
    background: linear-gradient(135deg, 
        var(--vx-white) 0%, 
        color-mix(in srgb, var(--vx-coral) 2%, transparent) 100%);
    border-left: 4px solid var(--vx-coral);
}

.solution-path {
    border-radius: 16px;
    background: linear-gradient(135deg, 
        var(--vx-white) 0%, 
        color-mix(in srgb, var(--vx-mint-light) 2%, transparent) 100%);
    border-left: 4px solid var(--vx-mint-light);
}

// Conclusion Section
.conclusion-insight {
    border-radius: 16px;
    background: linear-gradient(135deg, 
        var(--vx-white) 0%, 
        color-mix(in srgb, var(--vx-mint-light) 2%, transparent) 100%);
    border: 2px solid color-mix(in srgb, var(--vx-mint-light) 20%, transparent);
    
    .comparison-point {
        ul {
            padding-left: 20px;
            
            li {
                margin-bottom: 4px;
                color: mk.ink(80%);
            }
        }
    }
}

.audit-trail-explanation {
    border-radius: 12px;
    transition: all 0.3s ease;
    
    &:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 24px color-mix(in srgb, var(--vx-mint-strong) 10%, transparent);
    }
    
    .audit-scenario {
        border-left: 3px solid mk.$mint-on-light;
    }
}

.vulnetix-advantage {
    border-radius: 12px;
    border: 2px solid color-mix(in srgb, var(--vx-mint-light) 20%, transparent);
    background: linear-gradient(135deg, 
        color-mix(in srgb, var(--vx-mint-light) 5%, transparent) 0%, 
        color-mix(in srgb, var(--vx-mint-light) 2%, transparent) 100%);
    transition: all 0.3s ease;
    
    &:hover {
        transform: translateY(-4px);
        box-shadow: 0 12px 32px color-mix(in srgb, var(--vx-mint-light) 20%, transparent);
    }
}

.final-message {
    border-radius: 16px;
    background: linear-gradient(135deg, 
        var(--vx-white) 0%, 
        color-mix(in srgb, var(--vx-mint-strong) 2%, transparent) 100%);
    
    .action-stats {
        .stat-highlight {
            text-align: center;
            padding: 16px;
            
            .text-h4 {
                line-height: 1;
                margin-bottom: 4px;
            }
            
            .text-body-2 {
                color: var(--vx-fg-muted);
            }
        }
    }
}

// Animation keyframes
@keyframes float {
    0%, 100% {
        transform: translateY(0px);
    }
    50% {
        transform: translateY(-10px);
    }
}

@keyframes pulse {
    0%, 100% {
        transform: scale(1);
        opacity: 0.8;
    }
    50% {
        transform: scale(1.1);
        opacity: 1;
    }
}

@keyframes rotate {
    0% {
        transform: rotate(0deg);
    }
    100% {
        transform: rotate(360deg);
    }
}

// Dark theme adjustments
.v-theme--dark {
    .mermaid-container {
        background: color-mix(in srgb, var(--vx-cream) 20%, transparent);
    }
    
    .accuracy-comparison {
        th {
            background: color-mix(in srgb, var(--vx-mint-strong) 20%, transparent);
        }
    }
    
    .hero-section {
        background: linear-gradient(135deg, 
            var(--vx-white) 0%,
            color-mix(in srgb, var(--vx-coral) 5%, transparent) 100%);
    }
}

// Code blocks. The token colours come from prism-tomorrow.css: Prism's spans are
// v-html output, which scoped rules here cannot reach.
pre {
    font-family: mk.$mono;
    font-size: 0.875rem;
    line-height: 1.5;
    border-radius: 8px;
    overflow-x: auto;
    background: color-mix(in srgb, var(--vx-cream) 30%, transparent) !important;
    border: 1px solid mk.ink(12%);
    padding: 1rem;
    margin: 0;

    code {
        background: transparent !important;
        padding: 0;
        color: mk.ink(87%);
    }
}

// Responsive Design
@media (max-width: 960px) {
    .hero-title {
        font-size: 2rem;
    }
    
    .hero-subtitle {
        font-size: 1.1rem;
    }
    
    .section-header {
        text-align: center;
        
        h2 {
            font-size: 2rem;
        }
    }
}
</style>
