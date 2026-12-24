export interface AdvancedCommand {
    title: string
    code: string
    language?: string
}

export interface TroubleshootItem {
    title: string
    solution: string
}

export interface ContentSection {
    heading: string
    body: string
    code?: string
    codeLanguage?: string
    codeFilename?: string
}

export interface SastToolMeta {
    name: string
    slug: string
    iconSlug: string
    type: 'cli' | 'saas'
    language?: string
    formats: string[]
    tagline: string
    description: string
    keywords: string
    docsUrl: string
    repoUrl?: string
    installMethod?: 'go' | 'uv' | 'npx' | 'cargo' | 'dotnet' | 'gem' | 'composer' | 'binary' | 'docker'
    installCommand?: string
    scanCommand?: string
    scanLanguage?: string
    advancedCommands?: AdvancedCommand[]
    ciSnippet?: string
    troubleshooting?: TroubleshootItem[]
    saasExportSteps?: string[]
    saasExportCommand?: string

    // Rich prose content for tutorial pages
    overview?: string
    whatItDoes?: string
    prerequisites?: string[]
    installNotes?: string
    scanExplainer?: string
    outputExplainer?: string
    sections?: ContentSection[]
}

export const sastTools: SastToolMeta[] = [
    // ── Verified CLI tools ─────────────────────────────────────────────

    {
        name: 'Semgrep',
        slug: 'semgrep',
        iconSlug: 'semgrep',
        type: 'cli',
        language: 'Python, JavaScript, Go, Java, Ruby, and 30+ languages',
        formats: ['SARIF', 'CycloneDX'],
        tagline: 'Lightweight static analysis for 35+ languages with pattern-based and taint-tracking rules',
        description: 'Integrate Semgrep with Vulnesis. Run SAST scans across 35+ languages using community and custom rules, produce SARIF output, and upload for centralized vulnerability management.',
        keywords: 'Semgrep, SAST, SARIF, static analysis, taint analysis, Vulnesis, security scanning, OWASP',
        docsUrl: 'https://semgrep.dev/docs/cli-reference',
        repoUrl: 'https://github.com/semgrep/semgrep',
        installMethod: 'uv',
        installCommand: `# Recommended - run without global install
uv run --with semgrep semgrep --version

# Or install globally
pip install semgrep

# Or via Homebrew
brew install semgrep`,
        installNotes: 'Semgrep is a Python package but the core engine is written in OCaml. The <code>uv run --with</code> approach keeps your system clean: it creates a temporary environment, runs Semgrep, and tears it down. For CI/CD, <code>pip install semgrep</code> is more common since the environment is ephemeral anyway.',
        scanCommand: `uv run --with semgrep semgrep scan \\
  --config auto \\
  --sarif --sarif-output=semgrep.sarif .`,
        scanExplainer: 'The <code>--config auto</code> flag fetches rules curated for your project\'s languages from the Semgrep Registry. Semgrep detects languages from file extensions; no configuration needed. The <code>--sarif</code> flag prints SARIF to stdout while <code>--sarif-output</code> writes a copy to a file. Your code is never uploaded, only metadata about findings.',
        scanLanguage: 'bash',
        overview: 'Semgrep is a fast, open-source static analysis tool that finds bugs and enforces code standards using lightweight, pattern-based rules. Unlike traditional SAST tools that require a full build, Semgrep operates directly on source code. It supports <strong>35+ languages</strong> including Python, JavaScript/TypeScript, Java, Go, C/C++, C#, Ruby, Kotlin, Swift, PHP, Rust, and Scala. The rule syntax reads like the code you\'re searching for: if you can read the language, you can read the rule.',
        whatItDoes: 'Semgrep finds security vulnerabilities, logic bugs, and anti-patterns using two analysis modes: <strong>pattern matching</strong> (fast, precise, low false-positive) and <strong>taint tracking</strong> (follows data from untrusted sources to sensitive sinks across functions). The open-source engine handles single-file analysis. Semgrep Pro adds cross-file dataflow analysis for languages like Python, JavaScript, Java, C#, Go, and C/C++.',
        prerequisites: [
            'Python 3.9+ (for the CLI wrapper)',
            'Network access to fetch rules from the Semgrep Registry (or use local rules)',
        ],
        outputExplainer: 'The SARIF output includes one result per finding. Each result contains the rule ID (e.g., <code>python.lang.security.use-defusedxml.use-defusedxml</code>), the severity level, the file path and line range, and a message explaining the vulnerability and how to fix it. When <code>--dataflow-traces</code> is enabled, findings from taint rules also include the path from source to sink, showing exactly how untrusted data reaches the vulnerable function.',
        sections: [
            {
                heading: 'Choosing rulesets',
                body: 'Semgrep\'s power comes from its rule registry: thousands of community and Semgrep-maintained rules organized into <strong>rulesets</strong>. The most useful for security scanning:<ul><li><code>--config auto</code>: Curated rules for your project\'s detected languages. Good default.</li><li><code>--config p/security-audit</code>: Broader security rules, more findings, more noise.</li><li><code>--config p/owasp-top-ten</code>: Rules mapped to the OWASP Top 10 categories.</li><li><code>--config p/secrets</code>: Detect hardcoded secrets, API keys, tokens.</li><li><code>--config p/default</code>: The default ruleset (alias for auto).</li></ul>You can combine multiple rulesets. Each adds its rules to the scan; they don\'t override each other.',
                code: `# Security-focused scan with OWASP rules + secrets detection
uv run --with semgrep semgrep scan \\
  --config p/owasp-top-ten \\
  --config p/secrets \\
  --sarif --sarif-output=semgrep.sarif .`,
                codeLanguage: 'bash',
            },
            {
                heading: 'Writing custom rules',
                body: 'Semgrep rules are YAML files that describe patterns to match. You can target specific languages, use metavariables to capture values, and chain patterns with <code>pattern-either</code>, <code>pattern-not</code>, and <code>patterns</code> combinators. Place custom rules in a local directory and point Semgrep at them with <code>--config path/to/rules/</code>.',
                code: `# .semgrep/hardcoded-password.yml
rules:
  - id: hardcoded-password
    patterns:
      - pattern: password = "..."
    message: "Hardcoded password detected. Use environment variables or a secrets manager."
    languages: [python, javascript, typescript]
    severity: ERROR`,
                codeLanguage: 'yaml',
                codeFilename: '.semgrep/hardcoded-password.yml',
            },
            {
                heading: 'Scanning specific languages or directories',
                body: 'By default Semgrep scans everything it recognises. Use <code>--include</code> and <code>--exclude</code> with glob patterns to narrow scope. This is useful in monorepos where you want to scan only the changed service, or to skip generated code, vendored dependencies, and test fixtures that produce false positives.',
                code: `# Scan only Python files in src/
uv run --with semgrep semgrep scan \\
  --config auto \\
  --include "src/**/*.py" \\
  --sarif --sarif-output=semgrep.sarif .

# Scan everything except vendor and tests
uv run --with semgrep semgrep scan \\
  --config auto \\
  --exclude vendor --exclude "**/*_test.go" --exclude node_modules \\
  --sarif --sarif-output=semgrep.sarif .`,
                codeLanguage: 'bash',
            },
            {
                heading: 'Dataflow traces for taint analysis',
                body: 'Taint-tracking rules trace data from <strong>sources</strong> (user input, HTTP parameters, environment variables) through <strong>propagators</strong> to <strong>sinks</strong> (SQL queries, shell commands, file writes). The <code>--dataflow-traces</code> flag adds the full source-to-sink path to SARIF output, which is invaluable for understanding why a finding matters and how to fix it.',
                code: `uv run --with semgrep semgrep scan \\
  --config auto \\
  --dataflow-traces \\
  --sarif --sarif-output=semgrep.sarif .`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            {
                title: 'Scan with specific rulesets',
                code: `# OWASP Top 10
uv run --with semgrep semgrep scan --config p/owasp-top-ten --sarif --sarif-output=semgrep.sarif .

# Multiple configs
uv run --with semgrep semgrep scan --config p/security-audit --config p/secrets --sarif --sarif-output=semgrep.sarif .`,
            },
            {
                title: 'Limit memory usage',
                code: `uv run --with semgrep semgrep scan --config auto --max-memory 4096 --sarif --sarif-output=semgrep.sarif .`,
            },
            {
                title: 'JSON output for scripting',
                code: `uv run --with semgrep semgrep scan --config auto --json --json-output=semgrep.json .`,
            },
            {
                title: 'Run with Docker',
                code: `docker run --rm -v $(pwd):/src semgrep/semgrep semgrep scan --config auto --sarif --sarif-output=/src/semgrep.sarif /src`,
            },
        ],
        ciSnippet: `- name: Run Semgrep
  run: |
    pip install semgrep
    semgrep scan --config auto --sarif --sarif-output=semgrep.sarif .

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: semgrep
    path: semgrep.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Scan takes too long', solution: 'Use --exclude to skip vendor, node_modules, and test directories. Use a specific ruleset instead of --config auto. Use --max-memory to limit RAM.' },
            { title: 'Rules not matching expected files', solution: 'Semgrep detects languages from file extensions. Run semgrep scan --debug to see which files are being scanned and which languages are detected.' },
            { title: 'Memory issues on large repos', solution: 'Set --max-memory <MB> to cap memory. Split the scan: scan src/ and lib/ separately rather than the whole repo.' },
            { title: 'Exit code 1 when findings exist', solution: 'Semgrep exits with code 1 when findings are detected. In CI, use --error to make this the expected behavior, or check $? explicitly.' },
            { title: 'Semgrep Pro vs OSS', solution: 'The open-source engine handles single-file analysis. Cross-file dataflow (tracking taint across function calls in different files) requires Semgrep Pro. OSS is sufficient for most security scanning.' },
        ],
    },

    {
        name: 'GoSec',
        slug: 'gosec',
        iconSlug: 'go',
        type: 'cli',
        language: 'Go',
        formats: ['SARIF'],
        tagline: 'Security-focused linter for Go that catches common vulnerabilities',
        description: 'Integrate GoSec with Vulnesis. Scan Go source code for security anti-patterns including SQL injection, command injection, hardcoded credentials, weak cryptography, and insecure TLS settings.',
        keywords: 'GoSec, Go, SAST, SARIF, security scanner, SQL injection, crypto, Vulnesis',
        docsUrl: 'https://github.com/securego/gosec',
        repoUrl: 'https://github.com/securego/gosec',
        installMethod: 'go',
        installCommand: 'go install github.com/securego/gosec/v2/cmd/gosec@latest',
        installNotes: 'GoSec installs as a single binary via <code>go install</code>. Make sure <code>$GOPATH/bin</code> is in your <code>PATH</code>. GoSec requires Go 1.21+ and the code must compile; it works on the AST of valid Go code, not raw text.',
        scanCommand: 'gosec -fmt=sarif -out=gosec.sarif ./...',
        scanExplainer: 'The <code>./...</code> pattern scans all packages recursively from the current directory. GoSec analyses the Go AST (abstract syntax tree) and checks each function, statement, and expression against its rule set. The <code>-fmt=sarif</code> flag produces SARIF v2.1.0 output, and <code>-out</code> writes it to a file instead of stdout.',
        scanLanguage: 'bash',
        overview: 'GoSec inspects Go source code for security problems by analysing the AST. It ships with rules covering seven categories: <strong>G1xx</strong> (credentials, HTTP, cookies), <strong>G2xx</strong> (injection: SQL, templates, commands), <strong>G3xx</strong> (file handling: permissions, path traversal), <strong>G4xx</strong> (cryptography: weak ciphers, insecure TLS), <strong>G5xx</strong> (blocklisted imports like <code>net/http/cgo</code>), <strong>G6xx</strong> (Go-specific checks), and <strong>G7xx</strong> (taint analysis for injection). It runs as part of the Go toolchain: no daemon, no build system integration, just point it at your packages.',
        whatItDoes: 'GoSec catches real-world bugs that Go developers commonly write: hardcoded credentials (<code>G101</code>), unhandled errors on security-critical calls (<code>G104</code>), SQL string concatenation (<code>G201</code>), command injection via <code>exec.Command</code> with variables (<code>G204</code>), insecure TLS versions (<code>G402</code>), weak random number generation (<code>G404</code>), and more. Each finding includes the rule ID, severity (LOW/MEDIUM/HIGH), confidence level, the exact file and line, and a description of the risk.',
        prerequisites: [
            'Go 1.21+ installed',
            '$GOPATH/bin in your PATH',
            'Code must compile (gosec works on valid Go AST)',
        ],
        outputExplainer: 'Each SARIF result includes the GoSec rule ID (e.g., <code>G401 - Use of weak cryptographic primitive</code>), severity, confidence, file location, and a code snippet. The rule ID tells you exactly what class of vulnerability was found. High-confidence findings are usually real issues. Medium-confidence findings may need manual review, as GoSec can\'t always determine if a value is attacker-controlled.',
        sections: [
            {
                heading: 'Understanding GoSec rules',
                body: 'GoSec organises rules by category. The most actionable for security teams:<ul><li><strong>G101</strong>: Hardcoded credentials (passwords, API keys in source)</li><li><strong>G201-G203</strong>: SQL/template/command injection via string formatting</li><li><strong>G204</strong>: Subprocess launch with variable arguments</li><li><strong>G301-G307</strong>: File permissions, path traversal, temporary files</li><li><strong>G401-G406</strong>: Weak crypto (MD5, DES, RSA < 2048, insecure TLS min version)</li><li><strong>G501-G505</strong>: Blocklisted imports (crypto/md5, crypto/des, net/http/cgi)</li><li><strong>G601</strong>: Implicit memory aliasing in for loops (Go-specific)</li><li><strong>G701-G703</strong>: Taint-tracked SQL injection, command injection, XSS</li></ul>Use <code>-include</code> to run only specific rules, or <code>-exclude</code> to suppress known false positives.',
                code: `# Run only injection and crypto rules
gosec -include=G201,G202,G203,G204,G401,G402,G403 -fmt=sarif -out=gosec.sarif ./...

# Run everything except unhandled-error noise
gosec -exclude=G104 -fmt=sarif -out=gosec.sarif ./...`,
                codeLanguage: 'bash',
            },
            {
                heading: 'Suppressing false positives',
                body: 'When GoSec flags code that you\'ve reviewed and determined is safe, add a <code>#nosec</code> comment to suppress it. You can target specific rules so other checks still apply to that line. GoSec also supports a JSON config file for global suppression and audit mode.',
                code: `// Suppress all GoSec warnings on this line
client := &http.Client{
    Transport: &http.Transport{
        TLSClientConfig: &tls.Config{InsecureSkipVerify: true}, // #nosec G402
    },
}

// Or suppress multiple rules
password := "changeme" // #nosec G101 G402`,
                codeLanguage: 'go',
                codeFilename: 'example.go',
            },
            {
                heading: 'Configuring via JSON file',
                body: 'For teams, a shared config file is better than relying on inline comments. Create a JSON file that defines global settings, included/excluded rules, and package-level overrides.',
                code: `{
    "global": {
        "nosec": "enabled",
        "audit": "enabled"
    },
    "G101": {
        "pattern": "(?i)password|secret|apikey"
    },
    "G301": {
        "mode": 0750
    }
}`,
                codeLanguage: 'json',
                codeFilename: 'gosec-config.json',
            },
        ],
        advancedCommands: [
            {
                title: 'Severity and confidence filters',
                code: `# Only high severity, medium+ confidence
gosec -severity=high -confidence=medium -fmt=sarif -out=gosec.sarif ./...`,
            },
            {
                title: 'Include test files',
                code: `# Tests often contain intentionally insecure patterns - scan them anyway
gosec -tests -fmt=sarif -out=gosec.sarif ./...`,
            },
            {
                title: 'Scan specific packages',
                code: `gosec -fmt=sarif -out=gosec.sarif ./cmd/... ./internal/api/...`,
            },
            {
                title: 'Use JSON config file',
                code: `gosec -conf gosec-config.json -fmt=sarif -out=gosec.sarif ./...`,
            },
            {
                title: 'All available output formats',
                code: `# Available: json, yaml, csv, junit-xml, html, sonarqube, golint, sarif, text
gosec -fmt=json -out=gosec.json ./...
gosec -fmt=sonarqube -out=gosec-sonar.json ./...`,
            },
        ],
        ciSnippet: `- name: Setup Go
  uses: actions/setup-go@v6
  with:
    go-version: stable

- name: Install GoSec
  run: go install github.com/securego/gosec/v2/cmd/gosec@latest

- name: Run GoSec
  run: gosec -fmt=sarif -out=gosec.sarif ./...

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: gosec
    path: gosec.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'gosec: command not found', solution: 'Ensure $GOPATH/bin is in your PATH: export PATH=$PATH:$(go env GOPATH)/bin. Verify with which gosec.' },
            { title: 'Build errors during scan', solution: 'GoSec needs the code to compile. Run go build ./... first. Missing dependencies? Run go mod tidy.' },
            { title: 'No issues found', solution: 'GoSec only reports issues it\'s confident about. Simple code may not trigger rules. Try adding -tests to include test files, or write a test case with a known vulnerability (e.g., sql.Query with string concatenation).' },
            { title: '#nosec not working', solution: 'The #nosec comment must be on the same line as the flagged code. For multi-line expressions, put it on the line GoSec reports. Use #nosec G101 to suppress a specific rule.' },
            { title: 'Exit code 1 in CI', solution: 'GoSec exits with 1 when findings exist. Use -no-fail to always exit 0, or handle the exit code in your CI script.' },
        ],
    },

    {
        name: 'govulncheck',
        slug: 'govulncheck',
        iconSlug: 'go',
        type: 'cli',
        language: 'Go',
        formats: ['SARIF'],
        tagline: 'Official Go vulnerability scanner',
        description: 'Integrate govulncheck with Vulnesis. The official Go tool for finding known vulnerabilities in dependencies, with native SARIF output.',
        keywords: 'govulncheck, Go, vulnerability scanner, SARIF, SCA, Vulnesis',
        docsUrl: 'https://pkg.go.dev/golang.org/x/vuln/cmd/govulncheck',
        repoUrl: 'https://github.com/golang/vuln',
        installMethod: 'go',
        installCommand: 'go install golang.org/x/vuln/cmd/govulncheck@latest',
        scanCommand: 'govulncheck -format sarif ./... > govulncheck.sarif',
        scanLanguage: 'bash',
        overview: 'govulncheck is the official Go vulnerability scanner maintained by the Go team at Google. Unlike general-purpose SCA tools that flag every CVE in every dependency, govulncheck performs <strong>symbol-level analysis</strong>: it only reports vulnerabilities in functions your code actually calls. This means far fewer false positives: if you import a package but don\'t use the vulnerable function, govulncheck won\'t flag it.',
        whatItDoes: 'govulncheck builds a call graph of your application and checks each called function against the <a href="https://vuln.go.dev">Go Vulnerability Database</a>. It works in three scan modes: <strong>source</strong> (default, analyzes source code call graph), <strong>binary</strong> (analyzes compiled binaries), and <strong>query</strong> (checks module dependencies without call graph). Source mode traces from main() through every function call to determine if a vulnerable function is reachable.',
        prerequisites: ['Go 1.21+ installed', 'Must run inside a Go module (directory with go.mod)'],
        installNotes: '<code>go install golang.org/x/vuln/cmd/govulncheck@latest</code> installs the latest version. govulncheck is maintained by the Go team and updates with each Go release.',
        scanExplainer: '<code>./...</code> scans all packages recursively. <code>-format sarif</code> produces SARIF output to stdout; redirect to a file with <code>&gt;</code>. govulncheck exits with code 0 even when vulnerabilities are found (when using SARIF format), making it safe for CI pipelines.',
        outputExplainer: 'Each finding includes the Go vulnerability ID (e.g., GO-2024-1234), the affected module and package, the vulnerable function name, the call stack from your code to the vulnerable function, and the fixed version. The call stack is the key differentiator: it shows exactly <strong>how</strong> your code reaches the vulnerability.',
        sections: [{
            heading: 'Symbol-level vs module-level analysis',
            body: 'govulncheck\'s default <code>-scan=symbol</code> mode traces the call graph to identify which vulnerable functions are actually reachable. <code>-scan=module</code> gives a faster but broader check that reports all vulnerabilities in your dependency tree regardless of usage. Module-level is useful for compliance requirements.',
            code: `# Symbol-level (default) - precise, fewer false positives
govulncheck -format sarif ./... > govulncheck.sarif

# Module-level - broader, all deps
govulncheck -scan=module -format sarif ./... > govulncheck-modules.sarif

# Binary analysis - scan a compiled binary
govulncheck -mode=binary -format sarif ./myapp > govulncheck-binary.sarif`,
            codeLanguage: 'bash',
        }],
        advancedCommands: [
            {
                title: 'Scan a compiled binary',
                code: `# Scan a binary instead of source code
govulncheck -mode=binary -format sarif ./myapp > govulncheck.sarif`,
            },
            {
                title: 'Control scan depth',
                code: `# Module-level scan (fastest, least precise)
govulncheck -scan=module -format sarif ./... > govulncheck.sarif

# Symbol-level scan (default, most precise)
govulncheck -scan=symbol -format sarif ./... > govulncheck.sarif`,
            },
        ],
        ciSnippet: `- name: Install govulncheck
  run: go install golang.org/x/vuln/cmd/govulncheck@latest

- name: Run govulncheck
  run: govulncheck -format sarif ./... > govulncheck.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: govulncheck
    path: govulncheck.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Not in a Go module', solution: 'govulncheck must run inside a directory with a go.mod file. Use -mode=binary to scan compiled binaries instead.' },
            { title: 'No vulnerabilities found', solution: 'govulncheck only reports vulnerabilities in functions your code actually calls (symbol-level analysis). Use -scan=module for a broader check.' },
        ],
    },

    {
        name: 'Bandit',
        slug: 'bandit',
        iconSlug: 'python',
        type: 'cli',
        language: 'Python',
        formats: ['SARIF'],
        tagline: 'Python source code security analyzer',
        description: 'Integrate Bandit with Vulnesis. Scan Python code for common security issues and upload SARIF results.',
        keywords: 'Bandit, Python, SAST, SARIF, security scanner, Vulnesis',
        docsUrl: 'https://bandit.readthedocs.io/en/latest/',
        repoUrl: 'https://github.com/PyCQA/bandit',
        installMethod: 'uv',
        installCommand: `uv run --with 'bandit[sarif]' bandit --version`,
        scanCommand: `uv run --with 'bandit[sarif]' bandit -r . -f sarif -o bandit.sarif`,
        scanLanguage: 'bash',
        overview: 'Bandit is the standard Python SAST tool from PyCQA (the same group behind flake8 and pylint). It checks Python source code for common security issues: dangerous function calls, insecure imports, hardcoded passwords, SQL injection patterns, and more. Bandit is part of most Python security CI pipelines.',
        whatItDoes: 'Bandit parses the Python AST and runs plugins that check for specific anti-patterns. Each plugin has a test ID: <strong>B101</strong> (assert used), <strong>B301</strong> (pickle usage), <strong>B601</strong> (shell=True in subprocess), <strong>B602</strong> (subprocess with shell variables), etc. Plugins are organized by category: calls (B3xx), imports (B4xx), and general (B1xx, B5xx, B6xx, B7xx). Findings include severity (LOW/MEDIUM/HIGH) and confidence (LOW/MEDIUM/HIGH).',
        prerequisites: ['Python 3.9+', "pip install 'bandit[sarif]' for SARIF output support"],
        installNotes: 'The <code>[sarif]</code> extra is required for SARIF output; plain <code>pip install bandit</code> does not include it. With <code>uv run --with \'bandit[sarif]\'</code>, the extra is installed automatically in the ephemeral environment.',
        scanExplainer: 'The <code>-r</code> flag scans recursively from the given directory. <code>-f sarif</code> sets the output format to SARIF v2.1.0. <code>-o</code> writes the report to a file instead of stdout. Without <code>-r</code>, Bandit expects explicit file paths.',
        outputExplainer: 'Each finding has a test ID (B301, B601...), severity, confidence, file path, line number, and the offending code snippet. High confidence + high severity findings are almost always real issues worth fixing. Low confidence findings may need manual review, since Bandit can\'t always determine if a value is attacker-controlled.',
        sections: [
            {
                heading: 'Understanding Bandit test IDs',
                body: 'Bandit\'s rules are organized by category. The most critical for security:<ul><li><strong>B105-B107</strong>: Hardcoded passwords in function arguments, strings, and comparisons</li><li><strong>B301</strong>: Use of pickle (arbitrary code execution risk)</li><li><strong>B501</strong>: Requests with verify=False (disabling TLS verification)</li><li><strong>B601-B602</strong>: Shell injection via subprocess with shell=True or string formatting</li><li><strong>B608</strong>: SQL injection via string formatting</li><li><strong>B701</strong>: Jinja2 with autoescape disabled (XSS)</li></ul>Use <code>-s B101,B311</code> to skip noisy rules, or <code>-t B601,B602</code> to include only specific tests.',
            },
            {
                heading: 'Configuration with pyproject.toml',
                body: 'For teams, configure Bandit in <code>pyproject.toml</code> instead of passing flags every time. This keeps settings consistent across developers and CI.',
                code: `[tool.bandit]
exclude_dirs = ["tests", "venv", ".venv"]
skips = ["B101", "B311"]
targets = ["src"]`,
                codeLanguage: 'toml',
                codeFilename: 'pyproject.toml',
            },
            {
                heading: 'Ruff as a faster Bandit alternative',
                body: 'Ruff implements many Bandit checks under the <strong>S</strong> rule prefix (S101 = B101, S301 = B301, etc.) and runs 10-100x faster since it\'s written in Rust. If you\'re already using Ruff for linting, you can enable security rules without adding Bandit as a separate tool.',
                code: `# Run Ruff with Bandit-equivalent security rules
uv run --with ruff ruff check --select S --output-format sarif -o ruff-security.sarif .`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            {
                title: 'Skip specific tests',
                code: `# Skip B101 (assert) and B601 (shell injection)
uv run --with 'bandit[sarif]' bandit -r . -f sarif -o bandit.sarif -s B101,B601`,
            },
            {
                title: 'Scan with severity and confidence filters',
                code: `# Only report high severity, high confidence
uv run --with 'bandit[sarif]' bandit -r . -f sarif -o bandit.sarif -ll -ii`,
            },
            {
                title: 'Exclude directories',
                code: `uv run --with 'bandit[sarif]' bandit -r . -f sarif -o bandit.sarif --exclude ./tests,./venv`,
            },
        ],
        ciSnippet: `- name: Run Bandit
  run: |
    pip install 'bandit[sarif]'
    bandit -r . -f sarif -o bandit.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: bandit
    path: bandit.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'sarif format not available', solution: 'Install with the SARIF extra: pip install \'bandit[sarif]\' or uv run --with \'bandit[sarif]\'.' },
            { title: 'Too many false positives', solution: 'Use -s to skip noisy rules, or create a .bandit config file to exclude specific tests.' },
            { title: 'No Python files found', solution: 'Bandit scans .py files. Use -r to specify the source directory explicitly.' },
        ],
    },

    {
        name: 'Flawfinder',
        slug: 'flawfinder',
        iconSlug: 'cplusplus',
        type: 'cli',
        language: 'C / C++',
        formats: ['SARIF'],
        tagline: 'C/C++ source code security scanner',
        description: 'Integrate Flawfinder with Vulnesis. Scan C and C++ code for potential security flaws and upload SARIF results.',
        keywords: 'Flawfinder, C, C++, SAST, SARIF, security scanner, Vulnesis',
        docsUrl: 'https://dwheeler.com/flawfinder/',
        repoUrl: 'https://github.com/david-a-wheeler/flawfinder',
        installMethod: 'uv',
        installCommand: 'uv run --with flawfinder flawfinder --version',
        scanCommand: 'uv run --with flawfinder flawfinder --sarif . > flawfinder.sarif',
        scanLanguage: 'bash',
        overview: 'Flawfinder is a lightweight C/C++ source code scanner that finds potential security flaws by examining function calls known to be dangerous. It checks for buffer overflow risks (<code>strcpy</code>, <code>strcat</code>, <code>sprintf</code>), format string vulnerabilities (<code>printf</code> with variable format), race conditions (<code>access</code>/<code>open</code>), and other CWE-classified security weaknesses.',
        whatItDoes: 'Flawfinder scans source files for calls to risky functions and assigns a risk level (0-5) based on the function and its arguments. Level 5 is "immediate fix needed" (e.g., <code>gets()</code>), while level 1 is "worth reviewing". It\'s simpler than cppcheck (no AST analysis, just function call pattern matching) but it\'s fast and has zero dependencies. SARIF output via <code>--sarif</code>.',
        advancedCommands: [
            {
                title: 'Set minimum risk level',
                code: `# Only report risk level 3 and above (scale 0-5)
uv run --with flawfinder flawfinder --sarif --minlevel=3 . > flawfinder.sarif`,
            },
            {
                title: 'Scan specific files',
                code: `uv run --with flawfinder flawfinder --sarif src/main.c src/utils.c > flawfinder.sarif`,
            },
        ],
        ciSnippet: `- name: Run Flawfinder
  run: |
    pip install flawfinder
    flawfinder --sarif . > flawfinder.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: flawfinder
    path: flawfinder.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'No output generated', solution: 'Flawfinder only scans .c, .h, .cpp, .hpp files. Verify your source directory contains C/C++ files.' },
            { title: 'Too many low-risk hits', solution: 'Use --minlevel=2 or --minlevel=3 to filter low-risk findings.' },
        ],
    },

    {
        name: 'Ruff',
        slug: 'ruff',
        iconSlug: 'ruff',
        type: 'cli',
        language: 'Python',
        formats: ['SARIF'],
        tagline: 'Extremely fast Python linter with security rules',
        description: 'Integrate Ruff with Vulnesis. Fast Python linter with built-in security rules (Bandit equivalent) and native SARIF output.',
        keywords: 'Ruff, Python, linter, SAST, SARIF, security, Vulnesis',
        docsUrl: 'https://docs.astral.sh/ruff/',
        repoUrl: 'https://github.com/astral-sh/ruff',
        installMethod: 'uv',
        installCommand: 'uv run --with ruff ruff version',
        scanCommand: 'uv run --with ruff ruff check --output-format sarif -o ruff.sarif .',
        scanLanguage: 'bash',
        overview: 'Ruff is an extremely fast Python linter and formatter written in Rust. It implements 800+ lint rules from popular Python tools including <strong>flake8</strong>, <strong>isort</strong>, <strong>pyupgrade</strong>, and critically <strong>Bandit</strong> (security rules under the S prefix). Ruff can replace multiple tools in your Python toolchain (linter, formatter, import sorter, and security checker) while running 10-100x faster than the tools it replaces.',
        whatItDoes: 'For security scanning, Ruff\'s <strong>S rules</strong> (S1xx-S7xx) are direct equivalents of Bandit\'s B rules. S101 = B101 (assert), S301 = B301 (pickle), S601 = B601 (shell injection), etc. Ruff analyses the Python AST like Bandit but with a Rust-native parser that\'s dramatically faster. The <code>--output-format sarif</code> flag produces SARIF v2.1.0 output that can be uploaded to Vulnesis. Unlike Bandit, Ruff doesn\'t need an extra package for SARIF; it\'s built in.',
        sections: [
            {
                heading: 'Enabling security rules',
                body: 'By default, Ruff does not enable security rules. You need to explicitly select the <strong>S</strong> rule set. You can do this via the CLI flag or in your <code>pyproject.toml</code> configuration. The S rules map directly to Bandit IDs: S101 = B101, S301 = B301, etc.',
                code: `# CLI: enable all security rules
uv run --with ruff ruff check --select S --output-format sarif -o ruff.sarif .

# pyproject.toml configuration
[tool.ruff.lint]
select = ["S"]  # Enable all security rules
# Or combine with other rules:
# select = ["E", "F", "S"]`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            {
                title: 'Enable only security rules (Bandit equivalent)',
                code: `# S rules are Ruff\'s Bandit-equivalent security checks
uv run --with ruff ruff check --select S --output-format sarif -o ruff.sarif .`,
            },
            {
                title: 'Exclude directories and fix auto-fixable issues',
                code: `uv run --with ruff ruff check \\
  --exclude .venv,tests \\
  --output-format sarif -o ruff.sarif .`,
            },
        ],
        ciSnippet: `- name: Run Ruff
  run: |
    pip install ruff
    ruff check --output-format sarif -o ruff.sarif .

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: ruff
    path: ruff.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'No security rules triggered', solution: 'Ruff does not enable all rules by default. Use --select S to enable Bandit-equivalent security rules.' },
            { title: 'Config conflicts', solution: 'Ruff reads pyproject.toml and ruff.toml. Check for [tool.ruff] sections that may override CLI flags.' },
        ],
    },

    {
        name: 'njsscan',
        slug: 'njsscan',
        iconSlug: 'nodejsscan',
        type: 'cli',
        language: 'JavaScript / Node.js',
        formats: ['SARIF'],
        tagline: 'Semantic security scanner for Node.js applications',
        description: 'Integrate njsscan with Vulnesis. Scan Node.js applications for security vulnerabilities using semantic analysis with SARIF output.',
        keywords: 'njsscan, Node.js, JavaScript, SAST, SARIF, security scanner, Vulnesis',
        docsUrl: 'https://github.com/ajinabraham/njsscan',
        repoUrl: 'https://github.com/ajinabraham/njsscan',
        installMethod: 'uv',
        installCommand: 'uv run --with njsscan njsscan --version',
        scanCommand: 'uv run --with njsscan njsscan --sarif -o njsscan.sarif .',
        scanLanguage: 'bash',
        overview: 'njsscan (Node.js Security Scan) is a semantic SAST tool for Node.js applications. It uses <strong>semgrep</strong> and <strong>libsast</strong> under the hood for pattern matching and detects common Node.js security vulnerabilities including Express.js misconfigurations, insecure JWT handling, XSS via template injection, NoSQL injection, and server-side request forgery.',
        whatItDoes: 'njsscan scans .js, .jsx, .ts, and .tsx files using a curated set of Node.js-specific security rules. It produces SARIF 2.1.0 output via the <code>--sarif</code> flag. Unlike generic SAST tools, njsscan\'s rules are tuned for the Node.js ecosystem: Express middleware patterns, Mongoose query injection, Handlebars/EJS template injection, etc.',
        advancedCommands: [
            {
                title: 'Scan with missing controls detection',
                code: `uv run --with njsscan njsscan --missing-controls --sarif -o njsscan.sarif .`,
            },
        ],
        ciSnippet: `- name: Run njsscan
  run: |
    pip install njsscan
    njsscan --sarif -o njsscan.sarif .

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: njsscan
    path: njsscan.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'pydantic-core build error', solution: 'Latest njsscan (0.4.3+) pulls in semgrep which requires Rust for pydantic-core. Use an older version or install Rust toolchain.' },
            { title: 'No results', solution: 'njsscan scans .js and .jsx files. Verify your project contains JavaScript source files (not just TypeScript).' },
        ],
    },

    {
        name: 'Hadolint',
        slug: 'hadolint',
        iconSlug: 'docker',
        type: 'cli',
        language: 'Dockerfile',
        formats: ['SARIF'],
        tagline: 'Dockerfile linter with security best practices',
        description: 'Integrate Hadolint with Vulnesis. Lint Dockerfiles for security best practices and upload SARIF results.',
        keywords: 'Hadolint, Dockerfile, Docker, linter, SARIF, security, Vulnesis',
        docsUrl: 'https://github.com/hadolint/hadolint',
        repoUrl: 'https://github.com/hadolint/hadolint',
        installMethod: 'uv',
        installCommand: 'uv run --with hadolint-py hadolint --version',
        scanCommand: 'uv run --with hadolint-py hadolint -f sarif Dockerfile > hadolint.sarif',
        scanLanguage: 'bash',
        overview: 'Hadolint is a Dockerfile linter that enforces best practices from the Docker and CIS Docker Benchmark guidelines. It parses Dockerfiles and checks each instruction against rules for security, efficiency, and reliability. Hadolint also integrates ShellCheck to lint the shell commands inside <code>RUN</code> instructions, so you get Dockerfile linting and shell linting in one pass.',
        whatItDoes: 'Hadolint checks for issues like running as root (<code>DL3002</code>), using <code>latest</code> tag (<code>DL3007</code>), not pinning package versions in <code>apt-get install</code> (<code>DL3008</code>), <code>COPY</code> with wildcard that may include secrets (<code>DL3025</code>), and using <code>sudo</code> (<code>DL3004</code>). It supports SARIF output natively via <code>-f sarif</code>.',
        advancedCommands: [
            {
                title: 'Ignore specific rules',
                code: `# Ignore DL3008 (pin apt versions) and DL3018 (pin apk versions)
uv run --with hadolint-py hadolint --ignore DL3008 --ignore DL3018 -f sarif Dockerfile > hadolint.sarif`,
            },
            {
                title: 'Scan multiple Dockerfiles',
                code: `for f in Dockerfile Dockerfile.dev Dockerfile.prod; do
  uv run --with hadolint-py hadolint -f sarif "$f" > "hadolint-$(basename $f).sarif"
done`,
            },
        ],
        ciSnippet: `- name: Run Hadolint
  run: |
    pip install hadolint-py
    hadolint -f sarif Dockerfile > hadolint.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: hadolint
    path: hadolint.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'No Dockerfile found', solution: 'Hadolint expects a file named Dockerfile. Use hadolint -f sarif path/to/Dockerfile for custom paths.' },
            { title: 'ShellCheck warnings in Dockerfile', solution: 'Hadolint integrates ShellCheck for RUN instructions. Ignore specific rules with --ignore SC2086 or similar.' },
        ],
    },

    {
        name: 'zizmor',
        slug: 'zizmor',
        iconSlug: 'github',
        type: 'cli',
        language: 'GitHub Actions workflows',
        formats: ['SARIF'],
        tagline: 'Security scanner for GitHub Actions workflows',
        description: 'Integrate zizmor with Vulnesis. Scan GitHub Actions workflows for security vulnerabilities like injection attacks, excessive permissions, and unsafe patterns.',
        keywords: 'zizmor, GitHub Actions, SARIF, security scanner, workflow security, Vulnesis',
        docsUrl: 'https://docs.zizmor.sh/',
        repoUrl: 'https://github.com/woodruffw/zizmor',
        installMethod: 'uv',
        installCommand: 'uv run --with zizmor zizmor --version',
        scanCommand: 'uv run --with zizmor zizmor --format sarif .github/workflows/ > zizmor.sarif',
        scanLanguage: 'bash',
        overview: 'zizmor is a security scanner specifically for <strong>GitHub Actions workflows</strong>. It detects vulnerabilities in .yml workflow files including injection attacks via <code>${{github.event.*.body}}</code> expressions, excessive permissions, use of unpinned actions, and insecure patterns that allow supply chain attacks through Actions.',
        whatItDoes: 'zizmor parses GitHub Actions YAML files and checks for security anti-patterns. Key checks include: expression injection (untrusted data in <code>${{ }}</code> contexts), excessive <code>permissions:</code>, use of <code>pull_request_target</code> with checkout (a common supply chain attack vector), unpinned action references, and credential exposure. SARIF output via <code>--format sarif</code>.',
        advancedCommands: [
            {
                title: 'Scan specific workflow files',
                code: `uv run --with zizmor zizmor --format sarif .github/workflows/ci.yml > zizmor.sarif`,
            },
            {
                title: 'Scan with online audits (requires GITHUB_TOKEN)',
                code: `# Online mode checks referenced actions for known vulnerabilities
GITHUB_TOKEN=$GITHUB_TOKEN uv run --with zizmor zizmor --format sarif .github/workflows/ > zizmor.sarif`,
            },
        ],
        ciSnippet: `- name: Run zizmor
  run: |
    pip install zizmor
    zizmor --format sarif .github/workflows/ > zizmor.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: zizmor
    path: zizmor.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'No workflow files found', solution: 'zizmor expects a path to .github/workflows/ directory or individual YAML files.' },
            { title: 'Online audit failures', solution: 'Online audits require a valid GITHUB_TOKEN. Use offline mode by omitting the token.' },
        ],
    },

    {
        name: 'ESLint',
        slug: 'eslint',
        iconSlug: 'eslint',
        type: 'cli',
        language: 'JavaScript / TypeScript',
        formats: ['SARIF'],
        tagline: 'JavaScript/TypeScript linter with SARIF formatter',
        description: 'Integrate ESLint with Vulnesis. Lint JavaScript and TypeScript code with the Microsoft SARIF formatter and upload results.',
        keywords: 'ESLint, JavaScript, TypeScript, linter, SARIF, security, Vulnesis',
        docsUrl: 'https://eslint.org/docs/latest/',
        repoUrl: 'https://github.com/eslint/eslint',
        installMethod: 'npx',
        installCommand: 'npx eslint --version',
        scanCommand: 'npx eslint -f @microsoft/eslint-formatter-sarif -o eslint.sarif .',
        scanLanguage: 'bash',
        overview: 'ESLint is the standard JavaScript and TypeScript linter. While primarily a code quality tool, ESLint has security-relevant rules for detecting unsafe patterns like <code>eval()</code>, <code>innerHTML</code> assignment, and <code>dangerouslySetInnerHTML</code>. ESLint doesn\'t produce SARIF natively; you need the <code>@microsoft/eslint-formatter-sarif</code> package, which formats ESLint output as SARIF v2.1.0.',
        whatItDoes: 'ESLint analyses JavaScript/TypeScript AST and reports rule violations. For SARIF output, the Microsoft formatter wraps ESLint\'s findings in SARIF format with rule IDs, severity, file locations, and fix suggestions. Combined with security-focused plugins like <code>eslint-plugin-security</code>, ESLint becomes a capable SAST tool for JavaScript projects. The SARIF formatter works with both ESLint 8 (legacy config) and ESLint 9+ (flat config).',
        advancedCommands: [
            {
                title: 'Install the SARIF formatter as a dev dependency',
                code: `npm install --save-dev @microsoft/eslint-formatter-sarif
npx eslint -f @microsoft/eslint-formatter-sarif -o eslint.sarif src/`,
            },
            {
                title: 'Scan specific file types',
                code: `npx eslint --ext .js,.jsx,.ts,.tsx -f @microsoft/eslint-formatter-sarif -o eslint.sarif src/`,
            },
        ],
        ciSnippet: `- name: Install dependencies
  run: npm ci

- name: Run ESLint with SARIF
  run: npx eslint -f @microsoft/eslint-formatter-sarif -o eslint.sarif .

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: eslint
    path: eslint.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Formatter not found', solution: 'Install the SARIF formatter: npm install --save-dev @microsoft/eslint-formatter-sarif. The full package name is required in the -f flag.' },
            { title: 'ESLint config errors', solution: 'Ensure you have a valid ESLint config (.eslintrc.* or eslint.config.js). Run npx eslint --init to create one.' },
            { title: 'ESLint 9+ flat config', solution: 'ESLint 9 uses flat config by default. The SARIF formatter (@microsoft/eslint-formatter-sarif v3.1+) supports both config formats.' },
        ],
    },

    {
        name: 'Bearer CLI',
        slug: 'bearer',
        iconSlug: 'bearer',
        type: 'cli',
        language: 'JavaScript, Ruby, Java, PHP, Go, Python',
        formats: ['SARIF'],
        tagline: 'Data flow analysis for finding security risks',
        description: 'Integrate Bearer CLI with Vulnesis. Scan source code for data flow security risks including sensitive data exposure, with SARIF output.',
        keywords: 'Bearer, SAST, data flow, SARIF, security scanner, sensitive data, Vulnesis',
        docsUrl: 'https://docs.bearer.com/',
        repoUrl: 'https://github.com/Bearer/bearer',
        installMethod: 'binary',
        installCommand: 'curl -sfL https://raw.githubusercontent.com/Bearer/bearer/main/contrib/install.sh | sh -s -- -b /usr/local/bin',
        scanCommand: 'bearer scan --format sarif . > bearer.sarif',
        scanLanguage: 'bash',
        overview: 'Bearer is an open-source SAST tool focused on <strong>data flow analysis</strong>. Instead of just finding generic code patterns, Bearer traces how sensitive data (PII, credentials, tokens) flows through your application, from user input to storage, logging, or external services. It supports JavaScript, TypeScript, Ruby, Java, Go, PHP, and Python.',
        whatItDoes: 'Bearer builds a data flow graph of your application and checks it against detection rules. It answers questions like "Does user email get logged to stdout?" or "Is a credit card number passed to an unencrypted HTTP endpoint?". Findings are categorised as security risks or privacy violations. The <code>--scanner sast</code> flag runs security checks; <code>--scanner secrets</code> finds hardcoded credentials.',
        advancedCommands: [
            {
                title: 'Scan specific scanner type',
                code: `# Only run SAST scanner (skip secrets scanner)
bearer scan --scanner sast --format sarif . > bearer.sarif`,
            },
            {
                title: 'Scan with custom severity threshold',
                code: `# Only include critical and high findings
bearer scan --severity critical,high --format sarif . > bearer.sarif`,
            },
        ],
        ciSnippet: `- name: Install Bearer
  run: |
    curl -sfL https://raw.githubusercontent.com/Bearer/bearer/main/contrib/install.sh | sh -s -- -b /usr/local/bin

- name: Run Bearer scan
  run: bearer scan --format sarif . > bearer.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: bearer
    path: bearer.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Slow scan on large repos', solution: 'Use --skip-path to exclude vendor directories, or --scanner sast to skip the secrets scanner.' },
            { title: 'Language not detected', solution: 'Bearer auto-detects languages. If detection fails, check that source files have standard extensions.' },
        ],
    },

    {
        name: 'ShellCheck',
        slug: 'shellcheck',
        iconSlug: 'shellcheck',
        type: 'cli',
        language: 'Shell / Bash',
        formats: ['SARIF'],
        tagline: 'Static analysis for shell scripts',
        description: 'Integrate ShellCheck with Vulnesis. Lint shell scripts for bugs and security issues, convert to SARIF, and upload results.',
        keywords: 'ShellCheck, shell, bash, linter, SARIF, security, Vulnesis',
        docsUrl: 'https://www.shellcheck.net/',
        repoUrl: 'https://github.com/koalaman/shellcheck',
        installMethod: 'uv',
        installCommand: 'uv run --with shellcheck-py shellcheck --version',
        scanCommand: `# ShellCheck doesn\'t output SARIF natively - use JSON + converter
uv run --with shellcheck-py shellcheck -f json1 script.sh > shellcheck.json

# Or with shellcheck-sarif converter (requires Rust/cargo):
# cargo install shellcheck-sarif
# shellcheck -f json script.sh | shellcheck-sarif > shellcheck.sarif`,
        scanLanguage: 'bash',
        overview: 'ShellCheck is the definitive linter for shell scripts. It analyses Bash, sh, dash, and ksh scripts for common bugs, pitfalls, and style issues. Many of its checks are security-relevant: unquoted variables, command injection patterns, unsafe use of eval, and insecure temporary file handling. ShellCheck is used by CI/CD pipelines everywhere and integrates with most editors.',
        whatItDoes: 'ShellCheck parses shell scripts and checks each construct against its rule database. It catches issues that break scripts silently: unquoted variables that cause word splitting (<code>SC2086</code>), useless cat (<code>SC2002</code>), command injection via unescaped variables in eval (<code>SC2091</code>), and more. Each finding includes the rule code, a description, and a suggested fix. ShellCheck doesn\'t produce SARIF natively, so use JSON output and upload to Vulnesis.',
        advancedCommands: [
            {
                title: 'Scan all shell scripts in a directory',
                code: `find . -name '*.sh' -exec uv run --with shellcheck-py shellcheck -f json1 {} + > shellcheck.json`,
            },
            {
                title: 'Exclude specific warnings',
                code: `uv run --with shellcheck-py shellcheck -e SC2086,SC2034 -f json1 script.sh > shellcheck.json`,
            },
        ],
        ciSnippet: `- name: Run ShellCheck
  run: |
    pip install shellcheck-py
    find . -name '*.sh' -exec shellcheck -f json1 {} + > shellcheck.json

- name: Upload to Vulnesis
  run: vulnesis upload --file shellcheck.json`,
        troubleshooting: [
            { title: 'No SARIF output', solution: 'ShellCheck outputs JSON, not SARIF natively. Upload the JSON file; Vulnesis accepts ShellCheck JSON format.' },
            { title: 'Binary not found', solution: 'shellcheck-py is a Python wrapper that bundles the ShellCheck binary. Alternatively install via your system package manager.' },
        ],
    },

    // ��─ SaaS / Commercial tools ────────────────────────────────────────

    {
        name: 'GitHub CodeQL',
        slug: 'codeql',
        iconSlug: 'github',
        type: 'saas',
        language: 'JavaScript, Python, Java, C/C++, C#, Go, Ruby, Swift, Kotlin',
        formats: ['SARIF'],
        tagline: 'GitHub\'s semantic code analysis engine',
        description: 'Integrate GitHub CodeQL with Vulnesis. Export SARIF results from CodeQL analysis and upload for centralized vulnerability management.',
        keywords: 'GitHub CodeQL, SAST, SARIF, code scanning, Vulnesis',
        docsUrl: 'https://docs.github.com/en/code-security/codeql-cli',
        overview: 'CodeQL is GitHub\'s semantic code analysis engine that treats code as queryable data. You create a CodeQL database from source code, then run queries against it, like SQL but for code. CodeQL is free for public repositories on GitHub and available with GitHub Advanced Security for private repos. It supports JavaScript, TypeScript, Python, Java, C/C++, C#, Go, Ruby, Swift, and Kotlin.',
        whatItDoes: 'CodeQL compiles source code into a relational database capturing the AST, data flow graph, control flow graph, and type information. Queries written in the QL language traverse this database to find vulnerability patterns; for example, tracking tainted data from an HTTP request parameter through function calls to a SQL query. The code scanning query suites contain hundreds of queries maintained by GitHub\'s security research team, covering OWASP Top 10, CWE Top 25, and language-specific vulnerabilities.',
        saasExportSteps: [
            'CodeQL produces SARIF natively via GitHub Actions or the CodeQL CLI.',
            'Create a database: codeql database create <db> --language=<lang> --source-root=.',
            'Analyze: codeql database analyze <db> --format=sarif-latest --output=codeql.sarif --download',
            'Use --sarif-category=<language> when analyzing multiple databases per commit.',
            'Use --sarif-add-baseline-file-info for file coverage reporting.',
            'Download from GitHub API: GET /repos/{owner}/{repo}/code-scanning/analyses/{id} with Accept: application/sarif+json.',
        ],
        saasExportCommand: `# Step 1: Create CodeQL database
codeql database create codeql-db --language=javascript --source-root=.

# Step 2: Analyze and produce SARIF
codeql database analyze codeql-db \\
  --format=sarif-latest \\
  --output=codeql.sarif \\
  --sarif-add-baseline-file-info \\
  --download \\
  codeql/javascript-queries:codeql-suites/javascript-code-scanning.qls

# Or download from GitHub API
gh api repos/{owner}/{repo}/code-scanning/analyses/{id} \\
  -H "Accept: application/sarif+json" > codeql.sarif

# Upload to Vulnesis
vulnesis upload --file codeql.sarif`,
    },

    {
        name: 'Snyk Code',
        slug: 'snyk-code',
        iconSlug: 'snyk',
        type: 'saas',
        language: 'JavaScript, Python, Java, C/C++, Go, Ruby, PHP, and more',
        formats: ['SARIF'],
        tagline: 'AI-powered SAST from Snyk',
        description: 'Integrate Snyk Code with Vulnesis. Export SAST scan results as SARIF and upload for centralized management.',
        keywords: 'Snyk Code, SAST, SARIF, AI security, Vulnesis',
        docsUrl: 'https://docs.snyk.io/',
        overview: 'Snyk Code is Snyk\'s AI-powered SAST engine. It analyses source code for security vulnerabilities using semantic analysis and machine learning models trained on millions of real-world security fixes. Snyk Code supports 20+ languages including JavaScript, TypeScript, Python, Java, C#, Go, Ruby, PHP, Kotlin, and Swift. Scans are fast (typically under 60 seconds) because analysis runs on Snyk\'s cloud infrastructure; your code is <strong>not stored</strong>, only analyzed in transit.',
        whatItDoes: 'Snyk Code performs inter-file, inter-function dataflow analysis to find vulnerabilities like SQL injection, XSS, path traversal, insecure deserialization, and hardcoded secrets. It uses AI to understand code semantics (not just pattern matching), which means it catches vulnerabilities that look different syntactically but have the same security impact. Each finding includes a fix example based on real-world code changes.',
        saasExportSteps: [
            'Install the Snyk CLI: npm install -g snyk (or use npx snyk)',
            'Authenticate: snyk auth',
            'Run: snyk code test --sarif-file-output=snyk-code.sarif',
            'The --sarif-file-output flag saves SARIF while showing human-readable output on stdout.',
            'Use --severity-threshold=high to filter by severity.',
            'Upload the SARIF file to Vulnesis.',
        ],
        saasExportCommand: `# Install and authenticate
npm install -g snyk
snyk auth

# SAST scan with SARIF output
snyk code test --sarif-file-output=snyk-code.sarif

# With severity filter
snyk code test --severity-threshold=high --sarif-file-output=snyk-code.sarif

# SCA scan (open source dependencies)
snyk test --sarif-file-output=snyk-oss.sarif

# Container scan
snyk container test myimage:latest --sarif-file-output=snyk-container.sarif

# IaC scan
snyk iac test --sarif-file-output=snyk-iac.sarif

# Upload to Vulnesis
vulnesis upload --file snyk-code.sarif`,
    },

    {
        name: 'SonarQube',
        slug: 'sonarqube',
        iconSlug: 'sonarqube',
        type: 'saas',
        language: '30+ languages',
        formats: ['Proprietary'],
        tagline: 'Self-hosted code quality and security platform',
        description: 'Integrate SonarQube with Vulnesis. SonarQube uses a proprietary format, so export issues via the Web API for Vulnesis ingestion.',
        keywords: 'SonarQube, SAST, code quality, Vulnesis',
        docsUrl: 'https://docs.sonarsource.com/sonarqube-server/',
        overview: 'SonarQube is the most widely-deployed code quality and security platform, used by over 400,000 organizations. It supports 30+ languages and provides continuous inspection of code quality through static analysis. SonarQube detects bugs, vulnerabilities, security hotspots, and code smells. It runs as a self-hosted server that analyses code from CI/CD pipelines.',
        whatItDoes: 'SonarQube uses proprietary analysis engines to detect vulnerabilities categorized by OWASP Top 10, CWE, and SANS Top 25. It tracks issues over time, assigns them to developers, and provides a quality gate that can block deployments. SonarQube uses a <strong>proprietary output format</strong>, not SARIF natively. Export issues via the Web API for Vulnesis ingestion.',
        saasExportSteps: [
            'SonarQube does not natively export SARIF. It uses a proprietary format for analysis results.',
            'Use the SonarQube Web API to export issues: GET /api/issues/search with component and types parameters.',
            'Vulnesis supports SonarQube proprietary format; export issues as JSON from the API.',
        ],
        saasExportCommand: `# Export issues from SonarQube API
curl -u "$SONAR_TOKEN:" \\
  "$SONAR_URL/api/issues/search?componentKeys=my-project&types=VULNERABILITY&ps=500" \\
  > sonarqube-issues.json

# Upload to Vulnesis
vulnesis upload --file sonarqube-issues.json`,
    },

    {
        name: 'SonarCloud',
        slug: 'sonarcloud',
        iconSlug: 'sonarcloud',
        type: 'saas',
        language: '30+ languages',
        formats: ['Proprietary'],
        tagline: 'Cloud-hosted code quality and security platform',
        description: 'Integrate SonarCloud with Vulnesis. Export issues via the SonarCloud API for centralized vulnerability management.',
        keywords: 'SonarCloud, SAST, code quality, Vulnesis',
        docsUrl: 'https://docs.sonarsource.com/sonarqube-server/',
        overview: 'SonarCloud is the cloud-hosted version of SonarQube, offered as a SaaS service. It provides the same analysis capabilities without the overhead of hosting your own server. Free for open-source projects. Uses the same analysis engines and rules as SonarQube.',
        whatItDoes: 'Same analysis as SonarQube (bugs, vulnerabilities, security hotspots, code smells) delivered as a cloud service. Integrates directly with GitHub, GitLab, Bitbucket, and Azure DevOps. Like SonarQube, it uses a <strong>proprietary format</strong> for results export.',
        saasExportSteps: [
            'SonarCloud does not natively export SARIF. It uses the same proprietary format as SonarQube.',
            'Use the SonarCloud Web API to export issues.',
            'Vulnesis supports SonarQube/SonarCloud proprietary format.',
        ],
        saasExportCommand: `# Export issues from SonarCloud API
curl -u "$SONAR_TOKEN:" \\
  "https://sonarcloud.io/api/issues/search?componentKeys=my-project&types=VULNERABILITY&ps=500" \\
  > sonarcloud-issues.json

# Upload to Vulnesis
vulnesis upload --file sonarcloud-issues.json`,
    },

    {
        name: 'Checkmarx One',
        slug: 'checkmarx',
        iconSlug: 'checkmarx',
        type: 'saas',
        language: '30+ languages',
        formats: ['SARIF', 'CycloneDX', 'SPDX'],
        tagline: 'Enterprise application security platform',
        description: 'Integrate Checkmarx One with Vulnesis. Export SAST scan results as SARIF via the Checkmarx CLI.',
        keywords: 'Checkmarx One, SAST, SARIF, enterprise security, Vulnesis',
        docsUrl: 'https://docs.checkmarx.com/',
        overview: 'Checkmarx One is an enterprise application security platform that combines SAST, SCA, API security, IaC security, and container security into a unified platform. It supports 30+ programming languages and provides both cloud and on-premise deployment options. Checkmarx is widely used in regulated industries (finance, healthcare, government).',
        whatItDoes: 'Checkmarx performs deep dataflow analysis tracing tainted data from sources (HTTP parameters, database queries, file reads) through the entire application to sinks (SQL queries, file writes, command execution). The <code>cx</code> CLI exports results in SARIF, JSON, SBOM (CycloneDX/SPDX), and other formats.',
        saasExportSteps: [
            'Install the Checkmarx One CLI (cx) and authenticate.',
            'Run a scan or retrieve results from an existing scan.',
            'Export results in SARIF format using the results command.',
        ],
        saasExportCommand: `# Export scan results as SARIF
cx results show --scan-id <scan-id> --report-format sarif --output-name checkmarx

# Upload to Vulnesis
vulnesis upload --file checkmarx.sarif`,
    },

    {
        name: 'Veracode',
        slug: 'veracode',
        iconSlug: 'veracode',
        type: 'saas',
        language: '30+ languages',
        formats: ['SARIF'],
        tagline: 'Cloud-based application security testing',
        description: 'Integrate Veracode with Vulnesis. Export pipeline scan results as SARIF using the official converter GitHub Action.',
        keywords: 'Veracode, SAST, SARIF, application security, Vulnesis',
        docsUrl: 'https://docs.veracode.com/',
        overview: 'Veracode is a cloud-based application security testing platform offering SAST, DAST, SCA, and manual penetration testing. It analyses compiled binaries and bytecode: you upload your build artifact and Veracode analyses it in their cloud. Widely used in enterprises for compliance with PCI DSS, HIPAA, and SOC 2 requirements.',
        whatItDoes: 'Veracode\'s Pipeline Scan runs SAST on compiled artifacts (JARs, WARs, DLLs, etc.) and produces JSON results. The official <code>veracode-pipeline-scan-results-to-sarif</code> GitHub Action converts the JSON to SARIF format for integration with GitHub Code Scanning and Vulnesis.',
        saasExportSteps: [
            'Run a Veracode Pipeline Scan with -jo true to generate JSON results.',
            'Use the veracode-pipeline-scan-results-to-sarif GitHub Action to convert JSON to SARIF.',
            'The action accepts the JSON result file and outputs SARIF for GitHub Code Scanning.',
            'Upload the SARIF file to Vulnesis.',
        ],
        saasExportCommand: `# GitHub Actions workflow for Veracode + SARIF
- name: Veracode Pipeline Scan
  run: java -jar pipeline-scan.jar --file app.zip -jo true --json_output_file results.json
  env:
    VERACODE_API_KEY_ID: \${{ secrets.VERACODE_API_ID }}
    VERACODE_API_KEY_SECRET: \${{ secrets.VERACODE_API_KEY }}

# Convert to SARIF
- uses: veracode/veracode-pipeline-scan-results-to-sarif@v2
  with:
    pipeline-results-json: results.json
    output-results-sarif: veracode.sarif

# Upload to Vulnesis
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: veracode
    path: veracode.sarif
    if-no-files-found: warn`,
    },

    {
        name: 'Contrast Security',
        slug: 'contrast',
        iconSlug: 'contrast',
        type: 'saas',
        language: 'Java, .NET, Node.js, Python, Go, Ruby',
        formats: ['SARIF'],
        tagline: 'Runtime application security with SARIF export',
        description: 'Integrate Contrast Security with Vulnesis. Export security findings as SARIF and upload for centralized management.',
        keywords: 'Contrast Security, IAST, SARIF, runtime security, Vulnesis',
        docsUrl: 'https://docs.contrastsecurity.com/',
        overview: 'Contrast Security provides runtime application security (IAST/RASP) by instrumenting applications during testing and production. Unlike static analysis tools that scan source code, Contrast embeds security sensors inside the running application to detect vulnerabilities with full request context, dramatically reducing false positives.',
        whatItDoes: 'Contrast instruments Java, .NET, Node.js, Python, Go, and Ruby applications at runtime. When the instrumented app processes HTTP requests during testing, Contrast traces data flow from inputs to dangerous operations and reports confirmed vulnerabilities. Results can be exported as SARIF for Vulnesis integration.',
        saasExportSteps: [
            'Contrast Security can export findings as SARIF from the platform UI or via the API.',
            'Use the Contrast GitHub Action for automated SARIF generation in CI/CD.',
            'Download SARIF results from the Contrast TeamServer UI under the Reports section.',
        ],
        saasExportCommand: `# Via Contrast GitHub Action (in CI/CD)
# See: github.com/Contrast-Security-OSS/contrast-security-scan

# Upload to Vulnesis
vulnesis upload --file contrast.sarif`,
    },

    {
        name: 'Trunk Check',
        slug: 'trunk-check',
        iconSlug: 'trunk',
        type: 'saas',
        language: 'Multi-language meta-linter',
        formats: ['SARIF'],
        tagline: 'Unified linting platform with native SARIF output',
        description: 'Integrate Trunk Check with Vulnesis. Run multiple linters through Trunk\'s unified interface and export SARIF results.',
        keywords: 'Trunk Check, linter, SARIF, multi-language, Vulnesis',
        docsUrl: 'https://docs.trunk.io/check',
        overview: 'Trunk Check is a <strong>meta-linter</strong> that orchestrates 100+ linters and formatters through a unified CLI. Instead of configuring each tool separately, Trunk manages tool versions, configs, and output formats. It supports SARIF as both an input format (from tools) and output format.',
        whatItDoes: 'Trunk downloads, configures, and runs linters appropriate for your project\'s languages. It caches results, runs only on changed files, and produces unified output. For SARIF export, use <code>trunk check --output=sarif</code>.',
        saasExportSteps: [
            'Install the Trunk CLI.',
            'Run trunk check with SARIF output format.',
            'Upload the SARIF results to Vulnesis.',
        ],
        saasExportCommand: `# Install Trunk
curl https://get.trunk.io -fsSL | bash

# Run with SARIF output
trunk check --output-file=trunk.sarif --output=sarif .

# Upload to Vulnesis
vulnesis upload --file trunk.sarif`,
    },

    {
        name: 'Microsoft Security DevOps',
        slug: 'msdo',
        iconSlug: 'microsoft',
        type: 'saas',
        language: 'Multi-language (ESLint, Trivy, Terrascan, etc.)',
        formats: ['SARIF'],
        tagline: 'Microsoft\'s unified security scanning GitHub Action',
        description: 'Integrate Microsoft Security DevOps with Vulnesis. The MSDO GitHub Action runs multiple security tools and produces aggregated SARIF output.',
        keywords: 'Microsoft Security DevOps, MSDO, SARIF, GitHub Action, Vulnesis',
        docsUrl: 'https://learn.microsoft.com/en-us/azure/defender-for-cloud/azure-devops-extension',
        overview: 'Microsoft Security DevOps (MSDO) is a GitHub Action and Azure DevOps extension that runs multiple security tools in a single step. It orchestrates ESLint, Trivy, Terrascan, BinSkim, CredScan, and other Microsoft security tools, producing aggregated SARIF output.',
        whatItDoes: 'MSDO acts as a meta-scanner: it runs the appropriate security tools for your project and combines their output into SARIF format. The <code>microsoft/security-devops-action</code> GitHub Action handles tool installation, execution, and result aggregation automatically.',
        saasExportSteps: [
            'Add the microsoft/security-devops-action to your GitHub Actions workflow.',
            'The action runs multiple tools (ESLint, Trivy, Terrascan, etc.) and produces SARIF.',
            'SARIF files are saved to the .gdn directory. Upload to Vulnesis.',
        ],
        saasExportCommand: `# In GitHub Actions workflow
- uses: microsoft/security-devops-action@v1
  id: msdo

# Upload all SARIF files produced
- run: |
    for f in .gdn/*.sarif; do
      vulnesis upload --file "$f"
    done`,
    },

    {
        name: '42Crunch',
        slug: '42crunch',
        iconSlug: '42crunch',
        type: 'saas',
        language: 'OpenAPI / Swagger API definitions',
        formats: ['SARIF'],
        tagline: 'API security audit with SARIF output',
        description: 'Integrate 42Crunch with Vulnesis. Audit OpenAPI definitions for security issues and export SARIF results.',
        keywords: '42Crunch, API security, OpenAPI, SARIF, Vulnesis',
        docsUrl: 'https://docs.42crunch.com/',
        overview: '42Crunch specializes in <strong>API security</strong>: it analyses OpenAPI/Swagger specifications for security vulnerabilities, misconfigurations, and data exposure risks. It\'s the standard tool for securing REST APIs defined by OpenAPI contracts. The GitHub Action produces SARIF natively.',
        whatItDoes: '42Crunch audits OpenAPI definition files for 300+ security checks including authentication/authorization issues, data exposure through excessive response fields, injection risks in parameter definitions, and transport security. Each finding maps to the specific path/operation in your API spec.',
        saasExportSteps: [
            'Use the 42Crunch GitHub Action (api-security-audit-action) to scan OpenAPI specs.',
            'The action natively produces SARIF output.',
            'Upload the SARIF file to Vulnesis.',
        ],
        saasExportCommand: `# In GitHub Actions workflow
- uses: 42Crunch/api-security-audit-action@v3
  with:
    api-token: \${{ secrets.CRUNCH_API_TOKEN }}
    sarif-report: 42crunch.sarif

# Upload to Vulnesis
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: 42crunch
    path: 42crunch.sarif
    if-no-files-found: warn`,
    },

    {
        name: 'Security Code Scan',
        slug: 'security-code-scan',
        iconSlug: 'dotnet',
        type: 'cli',
        language: 'C# / .NET',
        formats: ['SARIF'],
        tagline: 'Roslyn-based .NET security analyzer',
        description: 'Integrate Security Code Scan with Vulnesis. Add the Roslyn analyzer to your .NET project and produce SARIF output via MSBuild.',
        keywords: 'Security Code Scan, .NET, C#, Roslyn, SARIF, Vulnesis',
        docsUrl: 'https://security-code-scan.github.io/',
        repoUrl: 'https://github.com/security-code-scan/security-code-scan',
        installMethod: 'dotnet',
        installCommand: 'dotnet add package SecurityCodeScan.VS2019',
        scanCommand: `dotnet build /p:ErrorLog=security-code-scan.sarif,version=2`,
        scanLanguage: 'bash',
        overview: 'Security Code Scan is an open-source Roslyn analyser for C#/VB.NET. It detects SQL injection, XSS, CSRF, XXE, LDAP injection, and other OWASP vulnerabilities during compilation. Zero configuration; runs on every <code>dotnet build</code>.',
        whatItDoes: 'Checks 30+ security patterns as a compiler diagnostic analyser. SARIF via the MSBuild <code>/p:ErrorLog=results.sarif,version=2</code> property.',
        advancedCommands: [
            {
                title: 'Configure in Directory.Build.props for all projects',
                code: `<!-- Directory.Build.props -->
<Project>
  <PropertyGroup>
    <ErrorLog>security-code-scan.sarif,version=2</ErrorLog>
  </PropertyGroup>
</Project>`,
                language: 'xml',
            },
        ],
        ciSnippet: `- name: Build with Security Code Scan
  run: dotnet build /p:ErrorLog=security-code-scan.sarif,version=2

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: security-code-scan
    path: security-code-scan.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'No SARIF output', solution: 'Ensure the ErrorLog MSBuild property includes version=2 for SARIF format.' },
            { title: 'Analyzer not running', solution: 'Verify the SecurityCodeScan NuGet package is referenced in your project file.' },
        ],
    },

    // ── Phase 2: Remaining CLI tools ───────────────────────────────────

    {
        name: 'OpenGrep',
        slug: 'opengrep',
        iconSlug: 'semgrep',
        type: 'cli',
        language: 'Python, JavaScript, Go, Java, Ruby, and 30+ languages',
        formats: ['SARIF'],
        tagline: 'Open-source Semgrep fork with community governance',
        description: 'Integrate OpenGrep with Vulnesis. A community fork of Semgrep with the same SARIF output capabilities.',
        keywords: 'OpenGrep, Semgrep fork, SAST, SARIF, static analysis, Vulnesis',
        docsUrl: 'https://github.com/opengrep/opengrep',
        repoUrl: 'https://github.com/opengrep/opengrep',
        installMethod: 'uv',
        installCommand: 'uv run --with semgrep opengrep --version',
        scanCommand: 'uv run --with semgrep opengrep scan --config auto --sarif --sarif-output=opengrep.sarif .',
        scanLanguage: 'bash',
        overview: 'OpenGrep is a community fork of Semgrep created after Semgrep Inc. changed the licensing of the Semgrep engine. OpenGrep maintains the same pattern-matching and taint-analysis capabilities with a commitment to open governance. It uses the same rule syntax and is compatible with existing Semgrep rules from the registry.',
        whatItDoes: 'OpenGrep works identically to Semgrep: it parses source code AST and matches against YAML rule definitions. It supports the same 30+ languages, the same <code>--sarif</code> output flag, and the same rule registries. The binary is distributed inside the <code>semgrep</code> Python package as <code>opengrep</code>.',
        advancedCommands: [
            { title: 'Scan with specific rulesets', code: `uv run --with semgrep opengrep scan --config p/security-audit --sarif --sarif-output=opengrep.sarif .` },
        ],
        ciSnippet: `- name: Run OpenGrep
  run: |
    pip install semgrep
    opengrep scan --config auto --sarif --sarif-output=opengrep.sarif .
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: opengrep
    path: opengrep.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'opengrep not found', solution: 'OpenGrep is bundled with the semgrep Python package. Install semgrep to get the opengrep binary.' },
        ],
    },

    {
        name: 'cppcheck',
        slug: 'cppcheck',
        iconSlug: 'cplusplus',
        type: 'cli',
        language: 'C / C++',
        formats: ['SARIF'],
        tagline: 'Static analysis for C/C++ code',
        description: 'Integrate cppcheck with Vulnesis. Detect bugs, undefined behaviour, and security issues in C/C++ code with SARIF output.',
        keywords: 'cppcheck, C, C++, SAST, SARIF, static analysis, Vulnesis',
        docsUrl: 'https://cppcheck.sourceforge.io/',
        repoUrl: 'https://github.com/danmar/cppcheck',
        installMethod: 'uv',
        installCommand: 'uv run --with cppcheck cppcheck --version',
        scanCommand: 'uv run --with cppcheck cppcheck --output-format=sarif --output-file=cppcheck.sarif src/',
        scanLanguage: 'bash',
        overview: 'cppcheck is an open-source static analysis tool for C and C++ code. It focuses on detecting undefined behaviour, memory leaks, buffer overflows, null pointer dereferences, and security-relevant issues without requiring a complete build environment. Unlike compiler warnings, cppcheck performs inter-procedural analysis across function calls.',
        whatItDoes: 'cppcheck analyses C/C++ source files and header files for bugs that compilers typically miss. Key checks include buffer overflows (<code>bufferAccessOutOfBounds</code>), memory leaks (<code>memleak</code>), null pointer dereferences (<code>nullPointer</code>), use-after-free, uninitialized variables, and format string vulnerabilities. SARIF output via <code>--output-format=sarif</code>.',
        advancedCommands: [
            { title: 'Enable all checks', code: `uv run --with cppcheck cppcheck --enable=all --output-format=sarif --output-file=cppcheck.sarif src/` },
            { title: 'Suppress specific warnings', code: `uv run --with cppcheck cppcheck --suppress=missingIncludeSystem --output-format=sarif --output-file=cppcheck.sarif src/` },
        ],
        ciSnippet: `- name: Run cppcheck
  run: |
    pip install cppcheck
    cppcheck --output-format=sarif --output-file=cppcheck.sarif src/
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: cppcheck
    path: cppcheck.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'No files analyzed', solution: 'cppcheck scans .c, .cpp, .h, .hpp files. Point it at a directory containing C/C++ source files.' },
            { title: 'Missing includes', solution: 'Use --suppress=missingIncludeSystem to suppress system include warnings, or use -I to specify include paths.' },
        ],
    },

    {
        name: 'Rust Clippy',
        slug: 'clippy',
        iconSlug: 'rust',
        type: 'cli',
        language: 'Rust',
        formats: ['SARIF'],
        tagline: 'Rust linter with SARIF output via clippy-sarif',
        description: 'Integrate Rust Clippy with Vulnesis. Lint Rust code and convert output to SARIF using the clippy-sarif converter.',
        keywords: 'Rust, Clippy, SAST, SARIF, linter, Vulnesis',
        docsUrl: 'https://doc.rust-lang.org/clippy/',
        repoUrl: 'https://github.com/rust-lang/rust-clippy',
        installMethod: 'cargo',
        installCommand: 'cargo install clippy-sarif',
        scanCommand: 'cargo clippy --message-format=json 2>&1 | clippy-sarif -o clippy.sarif',
        scanLanguage: 'bash',
        overview: 'Clippy is the official <strong>Rust</strong> linter, included with the Rust toolchain. It catches common mistakes, style issues, and performance problems. Many Clippy lints are security-relevant, detecting potential panics, unsafe code patterns, and incorrect error handling. Clippy doesn\'t produce SARIF natively; use the <code>clippy-sarif</code> converter.',
        whatItDoes: 'Clippy analyses Rust code through the compiler\'s MIR (Mid-level Intermediate Representation) and applies 700+ lints organized in categories: correctness, suspicious, style, complexity, performance, and restriction. The <code>clippy-sarif</code> tool converts Clippy\'s JSON output to SARIF format.',
        advancedCommands: [
            { title: 'Run with all lints', code: `cargo clippy --all-targets --all-features --message-format=json 2>&1 | clippy-sarif -o clippy.sarif` },
            { title: 'Deny warnings (fail on issues)', code: `cargo clippy --message-format=json -- -D warnings 2>&1 | clippy-sarif -o clippy.sarif` },
        ],
        ciSnippet: `- name: Install clippy-sarif
  run: cargo install clippy-sarif
- name: Run Clippy
  run: cargo clippy --message-format=json 2>&1 | clippy-sarif -o clippy.sarif
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: clippy
    path: clippy.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'clippy-sarif not found', solution: 'Install the converter: cargo install clippy-sarif. Clippy itself is included with the Rust toolchain.' },
            { title: 'No JSON output', solution: 'The --message-format=json flag must be passed to cargo clippy, not to clippy-sarif.' },
        ],
    },

    {
        name: 'Brakeman',
        slug: 'brakeman',
        iconSlug: 'ruby',
        type: 'cli',
        language: 'Ruby on Rails',
        formats: ['SARIF'],
        tagline: 'Security scanner for Ruby on Rails applications',
        description: 'Integrate Brakeman with Vulnesis. Scan Rails applications for security vulnerabilities with native SARIF output.',
        keywords: 'Brakeman, Ruby, Rails, SAST, SARIF, security scanner, Vulnesis',
        docsUrl: 'https://brakemanscanner.org/',
        repoUrl: 'https://github.com/presidentbeef/brakeman',
        installMethod: 'gem',
        installCommand: 'gem install brakeman',
        scanCommand: 'brakeman -f sarif -o brakeman.sarif',
        scanLanguage: 'bash',
        overview: 'Brakeman is a static analysis security scanner specifically for <strong>Ruby on Rails</strong> applications. It analyses Rails code for common web vulnerabilities without running the application. Brakeman understands Rails conventions (model associations, controller filters, route definitions), which gives it better accuracy than generic SAST tools on Rails code.',
        whatItDoes: 'Brakeman checks for SQL injection, XSS, command injection, mass assignment, CSRF, insecure redirects, file access vulnerabilities, and Rails-specific issues like unsafe <code>render</code> calls and insecure deserialization. It produces SARIF via <code>-f sarif</code>. Brakeman requires Ruby 3.2.0+ and a Rails application structure.',
        advancedCommands: [
            { title: 'Scan specific directory', code: `brakeman -p /path/to/rails/app -f sarif -o brakeman.sarif` },
            { title: 'Set confidence level', code: `# Only report high confidence findings\nbrakeman --confidence-level 2 -f sarif -o brakeman.sarif` },
        ],
        ciSnippet: `- name: Install Brakeman
  run: gem install brakeman
- name: Run Brakeman
  run: brakeman -f sarif -o brakeman.sarif
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: brakeman
    path: brakeman.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Not a Rails app', solution: 'Brakeman is Rails-specific. It requires a Rails app structure (config/environment.rb). Use -p to specify the app path.' },
            { title: 'Ruby version conflict', solution: 'Brakeman requires Ruby 3.2.0+. Check your Ruby version with ruby --version.' },
        ],
    },

    {
        name: 'PMD',
        slug: 'pmd',
        iconSlug: 'java',
        type: 'cli',
        language: 'Java, JavaScript, XML, and more',
        formats: ['SARIF'],
        tagline: 'Source code analyzer for Java and other languages',
        description: 'Integrate PMD with Vulnesis. Analyze Java and other language source code for potential bugs and security issues with SARIF output.',
        keywords: 'PMD, Java, SAST, SARIF, source code analyzer, Vulnesis',
        docsUrl: 'https://pmd.github.io/',
        repoUrl: 'https://github.com/pmd/pmd',
        installMethod: 'binary',
        installCommand: `# Download from GitHub releases
curl -L https://github.com/pmd/pmd/releases/latest/download/pmd-dist-7-latest-bin.zip -o pmd.zip
unzip pmd.zip`,
        scanCommand: 'pmd check -d src -R rulesets/java/quickstart.xml -f sarif > pmd.sarif',
        scanLanguage: 'bash',
        overview: 'PMD is a cross-language source code analyzer for Java, JavaScript, Apex, PLSQL, XML, and more. For security scanning, PMD\'s <strong>security ruleset</strong> (<code>category/java/security.xml</code>) detects hardcoded encryption keys, insecure random number generation, and other CWE-classified issues. PMD has been part of the Java ecosystem since 2002.',
        whatItDoes: 'PMD analyses source code AST against configurable rulesets. The security rules check for issues like hardcoded cryptographic keys, use of <code>java.util.Random</code> for security contexts, insecure Spring configurations, and XML external entity (XXE) vulnerabilities. SARIF output via <code>-f sarif</code> (since v6.31.0).',
        advancedCommands: [
            { title: 'Use security-specific rules', code: `pmd check -d src -R category/java/security.xml -f sarif > pmd.sarif` },
            { title: 'Scan multiple languages', code: `pmd check -d src --force-language xml -R rulesets/xml/basic.xml -f sarif > pmd-xml.sarif` },
        ],
        ciSnippet: `- name: Setup PMD
  uses: pmd/pmd-github-action@v2
  with:
    version: 'latest'
    rulesets: 'rulesets/java/quickstart.xml'
    analyzeModifiedFilesOnly: false
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: pmd
    path: pmd-report.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Java not found', solution: 'PMD requires Java 8+. Install a JDK and ensure java is in your PATH.' },
            { title: 'No rules specified', solution: 'PMD requires a -R ruleset argument. Use category/java/quickstart.xml for a default set or category/java/security.xml for security rules.' },
        ],
    },

    {
        name: 'SpotBugs',
        slug: 'spotbugs',
        iconSlug: 'java',
        type: 'cli',
        language: 'Java, Kotlin, Groovy, Scala',
        formats: ['SARIF'],
        tagline: 'Static analysis for JVM bytecode',
        description: 'Integrate SpotBugs with Vulnesis. Find bugs in compiled JVM bytecode with SARIF output.',
        keywords: 'SpotBugs, Java, SAST, SARIF, bytecode analysis, Vulnesis',
        docsUrl: 'https://spotbugs.github.io/',
        repoUrl: 'https://github.com/spotbugs/spotbugs',
        installMethod: 'binary',
        installCommand: `# Download from GitHub releases or use Gradle/Maven plugin
# Gradle: plugins { id 'com.github.spotbugs' version '6.0.0' }`,
        scanCommand: 'spotbugs -sarif=spotbugs.sarif target/classes',
        scanLanguage: 'bash',
        overview: 'SpotBugs analyses compiled JVM bytecode (Java, Kotlin, Groovy, Scala) to find bugs and security vulnerabilities. With the <strong>FindSecBugs</strong> plugin, it becomes a capable SAST tool covering OWASP Top 10 categories. SpotBugs works on compiled .class files, not source, so it catches issues that source-level tools miss.',
        whatItDoes: 'SpotBugs inspects bytecode patterns for null pointer dereferences, infinite loops, resource leaks, and (with FindSecBugs) SQL injection, XSS, LDAP injection, weak cryptography, and hardcoded credentials. SARIF output via <code>-sarif=report.sarif</code> (since v4.5.0).',
        advancedCommands: [
            { title: 'With FindSecBugs plugin (security rules)', code: `spotbugs -pluginList findsecbugs-plugin.jar -sarif=spotbugs.sarif target/classes` },
            { title: 'Gradle integration', code: `// build.gradle\nspotbugs {\n    showStackTraces = true\n    reportsDir = file("build/reports/spotbugs")\n}\nspotbugsMain {\n    reports {\n        sarif.required = true\n    }\n}`, language: 'groovy' },
        ],
        ciSnippet: `- name: Build project
  run: mvn compile
- name: Run SpotBugs
  run: spotbugs -sarif=spotbugs.sarif target/classes
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: spotbugs
    path: spotbugs.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'No class files', solution: 'SpotBugs analyzes compiled bytecode, not source. Run mvn compile or gradle build first.' },
            { title: 'SARIF flag not recognized', solution: 'SARIF output requires SpotBugs 4.5.0+. Update to the latest version.' },
        ],
    },

    {
        name: 'Detekt',
        slug: 'detekt',
        iconSlug: 'kotlin',
        type: 'cli',
        language: 'Kotlin',
        formats: ['SARIF'],
        tagline: 'Static code analysis for Kotlin',
        description: 'Integrate Detekt with Vulnesis. Analyze Kotlin code for code smells, complexity, and potential issues with SARIF output.',
        keywords: 'Detekt, Kotlin, SAST, SARIF, static analysis, Vulnesis',
        docsUrl: 'https://detekt.dev/',
        repoUrl: 'https://github.com/detekt/detekt',
        installMethod: 'binary',
        installCommand: `// build.gradle.kts
plugins {
    id("io.gitlab.arturbosch.detekt") version "1.23.7"
}`,
        scanCommand: `// In build.gradle.kts - enable SARIF reports
detekt {
    reports {
        sarif.required.set(true)
    }
}
// Then run: ./gradlew detekt`,
        scanLanguage: 'groovy',
        overview: 'Detekt is the standard static analysis tool for <strong>Kotlin</strong>. It checks for code smells, complexity, style issues, and potential bugs. While primarily a code quality tool, Detekt\'s rules catch security-relevant patterns like empty catch blocks that swallow exceptions, hardcoded credentials, and unsafe type casts. SARIF output is built in via the Gradle plugin.',
        whatItDoes: 'Detekt analyses Kotlin AST and checks against configurable rule sets. It runs as a Gradle plugin or standalone CLI. The <code>sarif.required.set(true)</code> Gradle config enables SARIF report generation alongside the standard HTML/XML reports.',
        advancedCommands: [
            { title: 'Run from CLI without Gradle', code: `# Download detekt-cli from GitHub releases
java -jar detekt-cli.jar --input src/main/kotlin --report sarif:detekt.sarif` },
        ],
        ciSnippet: `- name: Run Detekt
  run: ./gradlew detekt
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: detekt
    path: build/reports/detekt/detekt.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'SARIF report not generated', solution: 'Ensure sarif.required.set(true) is set in the detekt configuration block of your build.gradle.kts.' },
            { title: 'Gradle not found', solution: 'Use the Gradle wrapper: ./gradlew detekt. Or download detekt-cli for standalone use.' },
        ],
    },

    {
        name: 'Facebook Infer',
        slug: 'infer',
        iconSlug: 'meta',
        type: 'cli',
        language: 'Java, C, C++, Objective-C',
        formats: ['SARIF'],
        tagline: 'Static analysis for Java and C-family languages from Meta',
        description: 'Integrate Facebook Infer with Vulnesis. Detect null pointer exceptions, memory leaks, and concurrency issues.',
        keywords: 'Facebook Infer, Meta, SAST, SARIF, static analysis, Vulnesis',
        docsUrl: 'https://fbinfer.com/',
        repoUrl: 'https://github.com/facebook/infer',
        installMethod: 'binary',
        installCommand: `# macOS
brew install infer

# Linux - download from GitHub releases
curl -L https://github.com/facebook/infer/releases/latest/download/infer-linux-x86_64.tar.xz | tar xJ`,
        scanCommand: 'infer run --sarif -- javac MyFile.java',
        scanLanguage: 'bash',
        overview: 'Infer is Meta\'s static analyser for Java, C, C++, and Objective-C. It finds <strong>memory safety</strong> and <strong>concurrency</strong> bugs (null dereferences, resource leaks, data races, deadlocks) using separation logic for deep interprocedural analysis.',
        whatItDoes: 'Infer intercepts your build command (javac, mvn, make, gradle) and traces memory allocations, object lifetimes, and lock acquisitions across function boundaries. SARIF via <code>--sarif</code>.',
        advancedCommands: [
            { title: 'Analyze a build system project', code: `# With Maven\ninfer run --sarif -- mvn compile\n\n# With Gradle\ninfer run --sarif -- ./gradlew build\n\n# With Make (C/C++)\ninfer run --sarif -- make` },
        ],
        ciSnippet: `- name: Install Infer
  run: |
    curl -L https://github.com/facebook/infer/releases/latest/download/infer-linux-x86_64.tar.xz | tar xJ
    export PATH=$PATH:$(pwd)/infer-linux-x86_64/bin
- name: Run Infer
  run: infer run --sarif -- mvn compile
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: infer
    path: infer-out/report.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Infer not found', solution: 'Infer is distributed as a precompiled binary for Linux and macOS. On macOS use brew install infer.' },
            { title: 'Build command required', solution: 'Infer wraps a build command (javac, mvn, make, etc.). Pass the build command after --.' },
        ],
    },

    {
        name: 'DevSkim',
        slug: 'devskim',
        iconSlug: 'microsoft',
        type: 'cli',
        language: 'C#, Java, JavaScript, Python, PHP, and more',
        formats: ['SARIF'],
        tagline: 'Microsoft security linter supporting 9+ languages',
        description: 'Integrate DevSkim with Vulnesis. Scan code for security anti-patterns across multiple languages. SARIF is the default output format.',
        keywords: 'DevSkim, Microsoft, SAST, SARIF, security linter, Vulnesis',
        docsUrl: 'https://github.com/microsoft/DevSkim',
        repoUrl: 'https://github.com/microsoft/DevSkim',
        installMethod: 'dotnet',
        installCommand: 'dotnet tool install --global Microsoft.CST.DevSkim.CLI',
        scanCommand: 'devskim analyze -I /path/to/source -O devskim.sarif',
        scanLanguage: 'bash',
        overview: 'DevSkim is Microsoft\'s lightweight security linter that supports 9+ languages including C#, Java, JavaScript, Python, PHP, Go, Ruby, C/C++, and TypeScript. Unlike heavyweight SAST tools, DevSkim uses pattern-based rules focused on common security anti-patterns, so it\'s fast and has very low false positive rates.',
        whatItDoes: 'DevSkim scans source code for insecure patterns like weak cryptographic algorithms, hardcoded credentials, disabled SSL verification, and dangerous function usage. <strong>SARIF is the default output format</strong>; no special flags needed. Each finding includes the rule ID, severity, and a fix recommendation.',
        advancedCommands: [
            { title: 'Scan with specific severity', code: `devskim analyze -I . -O devskim.sarif --severity critical,important` },
            { title: 'Exclude directories', code: `devskim analyze -I . -O devskim.sarif --skip-git-ignored` },
        ],
        ciSnippet: `- name: Install DevSkim
  run: dotnet tool install --global Microsoft.CST.DevSkim.CLI
- name: Run DevSkim
  run: devskim analyze -I . -O devskim.sarif
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: devskim
    path: devskim.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: '.NET SDK required', solution: 'DevSkim requires the .NET SDK. Install from https://dotnet.microsoft.com/download.' },
            { title: 'SARIF is the default', solution: 'DevSkim outputs SARIF by default. No special format flag needed.' },
        ],
    },

    {
        name: 'Roslyn Analyzers',
        slug: 'roslyn',
        iconSlug: 'dotnet',
        type: 'cli',
        language: 'C# / .NET',
        formats: ['SARIF'],
        tagline: 'Microsoft .NET compiler-integrated code analysis',
        description: 'Integrate Roslyn Analyzers with Vulnesis. Use the .NET SDK to run compiler-integrated analysis and produce SARIF output via MSBuild.',
        keywords: 'Roslyn Analyzers, .NET, C#, SAST, SARIF, code analysis, Vulnesis',
        docsUrl: 'https://learn.microsoft.com/en-us/visualstudio/code-quality/roslyn-analyzers-overview',
        installMethod: 'dotnet',
        installCommand: `# Add the analyzer NuGet package
dotnet add package Microsoft.CodeAnalysis.NetAnalyzers`,
        scanCommand: 'dotnet build /p:ErrorLog=roslyn.sarif,version=2',
        scanLanguage: 'bash',
        overview: 'Roslyn Analyzers are code analysis rules that run inside the .NET compiler (Roslyn). Unlike standalone SAST tools, Roslyn analyzers execute during compilation: every build checks your code against hundreds of rules covering security, reliability, performance, and style. The <code>Microsoft.CodeAnalysis.NetAnalyzers</code> package includes the official Microsoft rules.',
        whatItDoes: 'Roslyn analyzers check C# and VB.NET code at compile time. Security rules detect issues like SQL injection, XSS, LDAP injection, insecure deserialization, and hardcoded credentials. SARIF output is produced via the MSBuild <code>ErrorLog</code> property: <code>/p:ErrorLog=results.sarif,version=2</code>.',
        advancedCommands: [
            { title: 'Configure in Directory.Build.props (all projects)', code: `<!-- Directory.Build.props -->\n<Project>\n  <PropertyGroup>\n    <ErrorLog>roslyn.sarif,version=2</ErrorLog>\n    <AnalysisLevel>latest</AnalysisLevel>\n    <AnalysisMode>All</AnalysisMode>\n  </PropertyGroup>\n</Project>`, language: 'xml' },
        ],
        ciSnippet: `- name: Build with analysis
  run: dotnet build /p:ErrorLog=roslyn.sarif,version=2
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: roslyn
    path: roslyn.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'No SARIF output', solution: 'Ensure ErrorLog property includes version=2. Without it, the SDK produces a binary log instead of SARIF.' },
            { title: 'Missing analyzers', solution: 'Add the Microsoft.CodeAnalysis.NetAnalyzers NuGet package to your project.' },
        ],
    },

    {
        name: 'BinSkim',
        slug: 'binskim',
        iconSlug: 'microsoft',
        type: 'cli',
        language: 'Windows PE, ELF, Mach-O binaries',
        formats: ['SARIF'],
        tagline: 'Microsoft binary security analyzer',
        description: 'Integrate BinSkim with Vulnesis. Analyze compiled binaries for security issues. SARIF is the default output format.',
        keywords: 'BinSkim, Microsoft, binary analysis, SARIF, security, Vulnesis',
        docsUrl: 'https://github.com/microsoft/binskim',
        repoUrl: 'https://github.com/microsoft/binskim',
        installMethod: 'dotnet',
        installCommand: 'dotnet tool install --global Microsoft.CodeAnalysis.BinSkim',
        scanCommand: 'binskim analyze myapp.exe --output binskim.sarif',
        scanLanguage: 'bash',
        overview: 'BinSkim is Microsoft\'s binary security analyzer for Windows PE, ELF, and Mach-O executables. Instead of scanning source code, BinSkim analyses <strong>compiled binaries</strong> for security properties: compiler flags, stack protection, ASLR compatibility, DEP enablement, and code signing. It\'s essential for validating that release builds have proper security mitigations.',
        whatItDoes: 'BinSkim checks compiled binaries for security compiler flags (stack canaries, control flow guard, ASLR), validates debug symbols aren\'t shipped in production, checks for known vulnerable compiler versions, and ensures code signing. <strong>SARIF is the default output format</strong>.',
        advancedCommands: [
            { title: 'Scan all DLLs in a directory', code: `binskim analyze "bin/**/*.dll" --output binskim.sarif --recurse` },
            { title: 'Scan ELF binaries (Linux)', code: `binskim analyze myapp --output binskim.sarif` },
        ],
        ciSnippet: `- name: Install BinSkim
  run: dotnet tool install --global Microsoft.CodeAnalysis.BinSkim
- name: Run BinSkim
  run: binskim analyze "build/**/*.dll" --output binskim.sarif
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: binskim
    path: binskim.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: '.NET SDK required', solution: 'BinSkim requires the .NET SDK. Install from https://dotnet.microsoft.com/download.' },
            { title: 'Unsupported binary format', solution: 'BinSkim supports Windows PE, ELF, and Mach-O binaries. Source code cannot be analyzed.' },
        ],
    },

    {
        name: 'Psalm',
        slug: 'psalm',
        iconSlug: 'php',
        type: 'cli',
        language: 'PHP',
        formats: ['SARIF'],
        tagline: 'PHP static analysis with security-focused taint analysis',
        description: 'Integrate Psalm with Vulnesis. Analyze PHP code for type errors and security issues like tainted data with SARIF output.',
        keywords: 'Psalm, PHP, SAST, SARIF, static analysis, taint analysis, Vulnesis',
        docsUrl: 'https://psalm.dev/',
        repoUrl: 'https://github.com/vimeo/psalm',
        installMethod: 'composer',
        installCommand: 'composer require --dev vimeo/psalm',
        scanCommand: './vendor/bin/psalm --output-format=sarif > psalm.sarif',
        scanLanguage: 'bash',
        overview: 'Psalm is a static analysis tool for <strong>PHP</strong> code developed by Vimeo. It performs type inference and flow analysis to find bugs, type errors, and security vulnerabilities. Psalm\'s <code>--taint-analysis</code> mode is particularly powerful for finding injection vulnerabilities by tracing data from HTTP inputs to dangerous sinks.',
        whatItDoes: 'Psalm performs type-checking, dead code detection, and taint analysis on PHP code. In taint mode, it tracks data from sources (<code>$_GET</code>, <code>$_POST</code>, <code>$_COOKIE</code>) through transformations to sinks (SQL queries, shell commands, file operations). SARIF output via <code>--output-format=sarif</code>.',
        advancedCommands: [
            { title: 'Run taint analysis (security focused)', code: `./vendor/bin/psalm --taint-analysis --output-format=sarif > psalm-taint.sarif` },
            { title: 'Set error level', code: `./vendor/bin/psalm --error-level=3 --output-format=sarif > psalm.sarif` },
        ],
        ciSnippet: `- name: Install Psalm
  run: composer require --dev vimeo/psalm
- name: Run Psalm
  run: ./vendor/bin/psalm --output-format=sarif > psalm.sarif
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: psalm
    path: psalm.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'No psalm.xml config', solution: 'Run ./vendor/bin/psalm --init to generate a psalm.xml config file.' },
            { title: 'Taint analysis slow', solution: '--taint-analysis is significantly slower than regular analysis. Run it separately in CI.' },
        ],
    },

    {
        name: 'PHPStan',
        slug: 'phpstan',
        iconSlug: 'php',
        type: 'cli',
        language: 'PHP',
        formats: ['SARIF'],
        tagline: 'PHP static analysis for finding bugs',
        description: 'Integrate PHPStan with Vulnesis. Analyze PHP code for bugs and type errors with SARIF output via the sarif formatter.',
        keywords: 'PHPStan, PHP, SAST, SARIF, static analysis, Vulnesis',
        docsUrl: 'https://phpstan.org/',
        repoUrl: 'https://github.com/phpstan/phpstan',
        installMethod: 'composer',
        installCommand: `composer require --dev phpstan/phpstan
composer require --dev jbelien/phpstan-sarif-formatter`,
        scanCommand: './vendor/bin/phpstan analyse --error-format=sarif src/ > phpstan.sarif',
        scanLanguage: 'bash',
        overview: 'PHPStan is a static analysis tool for <strong>PHP</strong> that focuses on finding bugs without running code. It performs type inference across function boundaries and detects type errors, undefined methods/properties, incorrect function arguments, and dead code. PHPStan needs a separate SARIF formatter package.',
        whatItDoes: 'PHPStan analyses PHP code at configurable strictness levels (0-9). Higher levels catch more issues but require more type annotations. SARIF output requires the <code>jbelien/phpstan-sarif-formatter</code> package: <code>--error-format=sarif</code>.',
        advancedCommands: [
            { title: 'Set analysis level', code: `./vendor/bin/phpstan analyse --level=8 --error-format=sarif src/ > phpstan.sarif` },
        ],
        ciSnippet: `- name: Install PHPStan
  run: |
    composer require --dev phpstan/phpstan
    composer require --dev jbelien/phpstan-sarif-formatter
- name: Run PHPStan
  run: ./vendor/bin/phpstan analyse --error-format=sarif src/ > phpstan.sarif
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: phpstan
    path: phpstan.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'SARIF format not available', solution: 'Install the SARIF formatter package: composer require --dev jbelien/phpstan-sarif-formatter.' },
            { title: 'No phpstan.neon config', solution: 'Create a phpstan.neon file or pass --level and paths via CLI arguments.' },
        ],
    },

    {
        name: 'MegaLinter',
        slug: 'megalinter',
        iconSlug: 'megalinter',
        type: 'cli',
        language: '50+ languages (meta-linter)',
        formats: ['SARIF'],
        tagline: 'Docker-based meta-linter for 50+ languages',
        description: 'Integrate MegaLinter with Vulnesis. Run 100+ linters across 50+ languages in a single Docker container with SARIF output.',
        keywords: 'MegaLinter, meta-linter, SAST, SARIF, Docker, multi-language, Vulnesis',
        docsUrl: 'https://megalinter.io/',
        repoUrl: 'https://github.com/oxsecurity/megalinter',
        installMethod: 'docker',
        installCommand: 'docker pull oxsecurity/megalinter:v8',
        scanCommand: `docker run --rm \\
  -v $(pwd):/tmp/lint \\
  -e SARIF_REPORTER=true \\
  oxsecurity/megalinter:v8`,
        scanLanguage: 'bash',
        overview: 'MegaLinter is a Docker-based <strong>meta-linter</strong> that runs 100+ linters across 50+ languages in a single container. It aggregates results from tools like ESLint, Bandit, GoSec, Hadolint, ShellCheck, Terraform validators, and more. Set <code>SARIF_REPORTER=true</code> to get consolidated SARIF output.',
        whatItDoes: 'MegaLinter auto-detects languages in your repository and runs the appropriate linters. It produces individual reports per linter and an aggregated SARIF report. Language-specific Docker images (e.g., <code>megalinter-python</code>) are available for faster execution when you only need specific languages.',
        advancedCommands: [
            { title: 'Scan specific language flavour', code: `docker run --rm -v $(pwd):/tmp/lint -e SARIF_REPORTER=true oxsecurity/megalinter-python:v8` },
            { title: 'Use config file', code: `# .mega-linter.yml\nSARIF_REPORTER: true\nENABLE_LINTERS:\n  - PYTHON_BANDIT\n  - JAVASCRIPT_ES` },
        ],
        ciSnippet: `- name: Run MegaLinter
  uses: oxsecurity/megalinter@v8
  env:
    SARIF_REPORTER: true
- name: Upload to Vulnesis
  run: |
    for f in megalinter-reports/sarif/*.sarif; do
      vulnesis upload --file "$f"
    done`,
        troubleshooting: [
            { title: 'Docker required', solution: 'MegaLinter runs as a Docker container. Install Docker or use the GitHub Action.' },
            { title: 'Too many linters', solution: 'Use .mega-linter.yml to enable only specific linters, or use a language-specific Docker image.' },
        ],
    },

    {
        name: 'Insider',
        slug: 'insider',
        iconSlug: 'insider',
        type: 'cli',
        language: 'Java, JavaScript, C#, and more',
        formats: ['SARIF'],
        tagline: 'OWASP-focused SAST for multiple languages',
        description: 'Integrate Insider with Vulnesis. Scan source code for OWASP-classified security vulnerabilities.',
        keywords: 'Insider, OWASP, SAST, security scanner, Vulnesis',
        docsUrl: 'https://github.com/insidersec/insider',
        repoUrl: 'https://github.com/insidersec/insider',
        installMethod: 'go',
        installCommand: 'go install github.com/insidersec/insider/cmd/insider@latest',
        scanCommand: `insider -tech javascript -target . -no-html
# Produces report.json - upload as JSON
vulnesis upload --file report.json`,
        scanLanguage: 'bash',
        overview: 'Insider is an open-source SAST tool focused on OWASP-classified vulnerabilities. It supports Java, JavaScript/TypeScript, C#, and mobile platforms (Android, iOS/Swift). The project is maintained by insidersec and outputs findings in JSON format (no native SARIF).',
        whatItDoes: 'Insider analyses source code against OWASP rules for injection, authentication issues, data exposure, and platform-specific vulnerabilities. Use <code>-tech</code> to specify the technology stack. Results are saved as <code>report.json</code>.',
        advancedCommands: [
            { title: 'Scan specific technology', code: `# Supported: javascript, java, csharp, android, ios, swift\ninsider -tech java -target ./src -no-html` },
        ],
        ciSnippet: `- name: Install Insider
  run: go install github.com/insidersec/insider/cmd/insider@latest
- name: Run Insider
  run: insider -tech javascript -target . -no-html
- name: Upload to Vulnesis
  run: vulnesis upload --file report.json`,
        troubleshooting: [
            { title: 'No SARIF output', solution: 'Insider outputs JSON, not SARIF natively. Upload the JSON file to Vulnesis which handles conversion.' },
            { title: '-tech flag required', solution: 'Specify the target technology: javascript, java, csharp, android, ios, or swift.' },
        ],
    },

    // ── Phase 3: Commercial/SaaS tools ─────────────────────────────────

    {
        name: 'OpenText Fortify',
        slug: 'fortify',
        iconSlug: 'opentext',
        type: 'saas',
        language: '25+ languages',
        formats: ['SARIF', 'CycloneDX', 'SPDX'],
        tagline: 'Enterprise SAST platform from OpenText',
        description: 'Integrate OpenText Fortify with Vulnesis. Export static analysis results via the FortifyVulnerabilityExporter or GitHub Action.',
        keywords: 'Fortify, OpenText, SAST, SARIF, enterprise security, Vulnesis',
        docsUrl: 'https://github.com/fortify/github-action',
        overview: 'OpenText Fortify (formerly Micro Focus, formerly HP) is one of the oldest enterprise SAST platforms, supporting 25+ languages. Fortify Static Code Analyzer (SCA) performs deep dataflow and control flow analysis to find complex vulnerabilities. It\'s heavily used in government and defense contractors due to its DISA STIG compliance.',
        whatItDoes: 'Fortify compiles source code into an intermediate representation and performs interprocedural taint analysis. Results are stored in FPR (Fortify Project Result) files. SARIF export is available through the <code>fortify/github-action</code> or the <code>FortifyVulnerabilityExporter</code> conversion tool.',
        saasExportSteps: [
            'Fortify does not natively export SARIF from the Fortify SSC UI.',
            'Use the fortify/github-action to produce SARIF in CI/CD workflows.',
            'Alternatively, use FortifyVulnerabilityExporter to convert FPR files to SARIF.',
            'The fcli (Fortify CLI) can download results and pipe through the exporter.',
        ],
        saasExportCommand: `# Using GitHub Action
- uses: fortify/github-action@v1
  with:
    sast-scan: true
  env:
    SSC_URL: \${{ secrets.SSC_URL }}
    SSC_TOKEN: \${{ secrets.SSC_TOKEN }}

# SARIF results are uploaded to GitHub Code Scanning
# Download from GitHub API for Vulnesis
vulnesis upload --file fortify.sarif`,
    },

    {
        name: 'Coverity',
        slug: 'coverity',
        iconSlug: 'coverity',
        type: 'saas',
        language: 'C, C++, C#, Java, JavaScript, Python, and more',
        formats: ['SARIF'],
        tagline: 'Synopsys enterprise SAST platform',
        description: 'Integrate Coverity with Vulnesis. Export analysis results as SARIF via the Synopsys GitHub Action.',
        keywords: 'Coverity, Synopsys, SAST, SARIF, enterprise security, Vulnesis',
        docsUrl: 'https://scan.coverity.com/',
        overview: 'Coverity (Synopsys) is a precision-focused SAST tool known for extremely low false positive rates. It analyses C, C++, C#, Java, JavaScript, Python, Go, Ruby, and more. Coverity is used in safety-critical industries (automotive, aerospace, medical devices) where false positives waste expensive engineering time.',
        whatItDoes: 'Coverity performs whole-program interprocedural analysis using its proprietary analysis engine. It finds null pointer dereferences, resource leaks, buffer overflows, injection vulnerabilities, and concurrency defects. SARIF export is available through the <code>synopsys-action</code> GitHub Action.',
        saasExportSteps: [
            'Run Coverity analysis using cov-build and cov-analyze.',
            'Use cov-format-errors to export results. The Synopsys GitHub Action handles SARIF output.',
            'Alternatively, use the community JSON-to-SARIF converter.',
        ],
        saasExportCommand: `# Using Synopsys GitHub Action
- uses: synopsys-sig/synopsys-action@v1
  with:
    coverity_url: \${{ secrets.COV_URL }}
    coverity_user: \${{ secrets.COV_USER }}
    coverity_passphrase: \${{ secrets.COV_PASSPHRASE }}
    coverity_project_name: my-project

# SARIF uploaded to GitHub Code Scanning
vulnesis upload --file coverity.sarif`,
    },

    {
        name: 'Puma Scan Pro',
        slug: 'pumascan',
        iconSlug: 'dotnet',
        type: 'saas',
        language: 'C# / .NET',
        formats: ['SARIF'],
        tagline: '.NET Roslyn-based security analyzer',
        description: 'Integrate Puma Scan with Vulnesis. As a Roslyn analyzer, it produces SARIF via the .NET SDK ErrorLog mechanism.',
        keywords: 'Puma Scan, .NET, C#, Roslyn, SARIF, security, Vulnesis',
        docsUrl: 'https://pumasecurity.io/',
        overview: 'Puma Scan is a .NET Roslyn-based security analyser for C# applications. Runs during compilation checking for SQL injection, XSS, path traversal, and .NET-specific vulnerabilities.',
        whatItDoes: 'As a Roslyn analyser, Puma Scan inspects C# AST at compile time. SARIF via the standard MSBuild <code>ErrorLog</code> property.',
        saasExportSteps: [
            'Puma Scan is a Roslyn analyzer that integrates into the .NET build process.',
            'Add the NuGet package to your project.',
            'Build with the ErrorLog MSBuild property to produce SARIF output.',
        ],
        saasExportCommand: `# Add Puma Scan to your project
dotnet add package Puma.Security.Rules

# Build with SARIF output
dotnet build /p:ErrorLog=pumascan.sarif,version=2

# Upload to Vulnesis
vulnesis upload --file pumascan.sarif`,
    },

    {
        name: 'ShiftLeft / Qwiet AI',
        slug: 'shiftleft',
        iconSlug: 'shiftleft',
        type: 'saas',
        language: 'Java, C#, JavaScript, Go, Python',
        formats: ['SARIF'],
        tagline: 'AI-powered code analysis (acquired by OpenText)',
        description: 'ShiftLeft (Qwiet AI) was acquired by OpenText in 2024 and may have been consolidated into the Fortify product line.',
        keywords: 'ShiftLeft, Qwiet AI, SAST, SARIF, Vulnesis',
        docsUrl: 'https://github.com/ShiftLeftSecurity',
        overview: 'ShiftLeft (Qwiet AI) was an AI-powered SAST platform <strong>acquired by OpenText in 2024</strong>. Its technology has been incorporated into the Fortify product line. The standalone CLI may no longer be available.',
        whatItDoes: 'ShiftLeft performed code property graph analysis for deep vulnerability detection. Check the Fortify integration guide for migration options.',
        saasExportSteps: [
            'ShiftLeft (Qwiet AI) was acquired by OpenText in 2024.',
            'The sl CLI previously supported --sarif output for SAST results.',
            'Check the Fortify integration guide for the latest workflow.',
        ],
        saasExportCommand: `# Legacy ShiftLeft CLI (may no longer be available)
sl analyze --sarif --app myapp .
vulnesis upload --file shiftleft.sarif`,
    },

    {
        name: 'Apiiro',
        slug: 'apiiro',
        iconSlug: 'apiiro',
        type: 'saas',
        language: 'Multi-language',
        formats: ['SARIF'],
        tagline: 'Application risk management platform',
        description: 'Apiiro is an application risk management platform. Contact Apiiro support for SARIF export capabilities.',
        keywords: 'Apiiro, SAST, application risk, Vulnesis',
        docsUrl: 'https://apiiro.com/',
        overview: 'Apiiro is an application risk management platform that maps code changes to business risk. It correlates developer behaviour, code changes, and deployment patterns. Documentation is customer-gated.',
        whatItDoes: 'Apiiro goes beyond SAST by correlating code with architecture and business context. Contact Apiiro for integration details.',
        saasExportSteps: [
            'Apiiro documentation is available to customers only.',
            'Contact Apiiro support for SARIF export configuration.',
            'Apiiro integrates with GitHub Code Scanning which produces SARIF.',
        ],
    },

    {
        name: 'Cycode',
        slug: 'cycode',
        iconSlug: 'cycode',
        type: 'saas',
        language: 'Multi-language',
        formats: ['SARIF'],
        tagline: 'Application security posture management',
        description: 'Integrate Cycode with Vulnesis. Export SAST findings via the Cycode CLI or platform integration.',
        keywords: 'Cycode, SAST, SARIF, application security, Vulnesis',
        docsUrl: 'https://docs.cycode.com/',
        overview: 'Cycode is an ASPM platform providing SAST, SCA, secrets scanning, and CI/CD security. Offers a CLI and GitHub integration for automated scanning.',
        whatItDoes: 'Cycode scans source code, dependencies, infrastructure, and CI/CD pipelines. Check Cycode documentation for SARIF export options.',
        saasExportSteps: [
            'Install the Cycode CLI and authenticate.',
            'Run a scan and export results. Check Cycode docs for SARIF output options.',
            'Cycode integrates with GitHub Code Scanning for SARIF upload.',
        ],
        saasExportCommand: `# Cycode CLI (check docs for latest flags)
cycode scan --format sarif -o cycode.sarif .
vulnesis upload --file cycode.sarif`,
    },

    {
        name: 'Mend SAST',
        slug: 'mend-sast',
        iconSlug: 'mend',
        type: 'saas',
        language: 'Multi-language',
        formats: ['SARIF'],
        tagline: 'Application security from Mend (formerly WhiteSource)',
        description: 'Integrate Mend SAST with Vulnesis. Export security findings from the Mend platform.',
        keywords: 'Mend, SAST, SARIF, WhiteSource, application security, Vulnesis',
        docsUrl: 'https://docs.mend.io/',
        overview: 'Mend (formerly WhiteSource) provides SCA and SAST capabilities. Mend SAST analyses source code for security vulnerabilities across multiple languages with CI/CD and IDE integrations.',
        whatItDoes: 'Uses pattern matching and dataflow analysis to detect vulnerabilities. Check Mend documentation for SARIF export configuration.',
        saasExportSteps: [
            'Mend provides SAST as part of its application security platform.',
            'Use the Mend CLI for scanning and result export.',
            'Check Mend documentation for SARIF output configuration.',
        ],
        saasExportCommand: `# Mend CLI (check docs for latest flags)
mend sast scan --format sarif -o mend.sarif .
vulnesis upload --file mend.sarif`,
    },

    {
        name: 'Aikido Security',
        slug: 'aikido',
        iconSlug: 'aikido',
        type: 'saas',
        language: 'Multi-language',
        formats: ['SARIF'],
        tagline: 'Developer-friendly application security platform',
        description: 'Integrate Aikido Security with Vulnesis. Export security findings from the Aikido platform.',
        keywords: 'Aikido Security, SAST, SARIF, application security, Vulnesis',
        docsUrl: 'https://docs.aikido.dev/',
        overview: 'Aikido Security combines SAST, DAST, SCA, secrets, IaC, and container scanning in a single developer-friendly platform. Integrates with GitHub, GitLab, and Bitbucket.',
        whatItDoes: 'Aggregates results from multiple engines with deduplication and unified triage. Check Aikido documentation for SARIF export.',
        saasExportSteps: [
            'Aikido Security provides CI integration for automated scanning.',
            'Check Aikido documentation for SARIF export options.',
            'Results can be exported from the Aikido dashboard.',
        ],
    },

    // ── SCA - Software Composition Analysis ────────────────────────────

    {
        name: 'Snyk Open Source',
        slug: 'snyk-oss',
        iconSlug: 'snyk',
        type: 'saas',
        formats: ['SARIF', 'CycloneDX', 'SPDX'],
        tagline: 'Developer-first SCA with fix advice, licence checks, and reachability analysis',
        description: 'Integrate Snyk Open Source with Vulnesis. Use the Snyk CLI to scan dependencies, produce SARIF or CycloneDX SBOMs, and upload findings for centralised tracking.',
        keywords: 'Snyk, SCA, open source, dependency vulnerabilities, SARIF, CycloneDX, SPDX, licence compliance, Vulnesis',
        docsUrl: 'https://docs.snyk.io/scan-with-snyk/snyk-open-source',
        overview: 'Snyk Open Source is a commercial SCA platform with a powerful free tier. The Snyk CLI connects to Snyk\'s vulnerability database (which includes curated fix advice beyond raw CVE data) and can also generate CycloneDX or SPDX SBOMs via the <code>snyk sbom</code> subcommand. Snyk supports npm, Yarn, pip, Poetry, Maven, Gradle, Go modules, Cargo, Gem, Composer, NuGet, Swift/CocoaPods, and more. It is one of the few SCA tools that integrates reachability analysis for Java and JavaScript projects.',
        whatItDoes: '<code>snyk test</code> scans your dependency manifest and lockfile against Snyk\'s advisory database and exits with a non-zero code when vulnerabilities are found. <code>--sarif-file-output</code> saves results as SARIF without altering the human-readable stdout output. <code>snyk sbom</code> generates a standalone CycloneDX 1.6 or SPDX 2.3 SBOM without performing a vulnerability check; use this to hand an inventory to Vulnesis or Dependency-Track.',
        prerequisites: [
            'Node.js 16+ (npm is used to install the Snyk CLI)',
            'Snyk account (sign up free at snyk.io)',
            'SNYK_TOKEN environment variable or run snyk auth to authenticate',
        ],
        saasExportSteps: [
            'Install the Snyk CLI: npm install -g snyk',
            'Authenticate: snyk auth (opens browser) or set SNYK_TOKEN env var',
            'Scan and export SARIF: snyk test --sarif-file-output=snyk-oss.sarif',
            'Or generate a CycloneDX SBOM: snyk sbom --format=cyclonedx1.6+json --json-file-output=snyk-bom.cdx.json',
            'Upload to Vulnesis: vulnesis upload --file snyk-oss.sarif',
        ],
        saasExportCommand: `# SARIF vulnerability report
snyk test --sarif-file-output=snyk-oss.sarif
vulnesis upload --file snyk-oss.sarif

# CycloneDX 1.6 SBOM
snyk sbom --format=cyclonedx1.6+json --json-file-output=snyk-bom.cdx.json
vulnesis upload --file snyk-bom.cdx.json

# SPDX 2.3 SBOM
snyk sbom --format=spdx2.3+json --json-file-output=snyk-bom.spdx.json
vulnesis upload --file snyk-bom.spdx.json`,
        sections: [
            {
                heading: 'snyk test vs snyk sbom',
                body: '<code>snyk test</code> is a <em>vulnerability check</em>: it queries Snyk\'s database and reports CVEs. <code>snyk sbom</code> is an <em>inventory generator</em>: it produces a bill of materials without checking for vulnerabilities. For Vulnesis, use <code>snyk test --sarif-file-output</code> for vulnerability findings, or <code>snyk sbom</code> to hand Vulnesis a dependency inventory it can correlate against its own sources.',
                code: `# Test for vulnerabilities
snyk test --sarif-file-output=snyk-oss.sarif --all-projects

# Generate SBOM only (no vulnerability check)
snyk sbom --format=cyclonedx1.6+json --json-file-output=snyk-bom.cdx.json`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Test all projects in a monorepo', code: 'snyk test --all-projects --sarif-file-output=snyk-oss.sarif' },
            { title: 'Generate CycloneDX 1.6 SBOM', code: 'snyk sbom --format=cyclonedx1.6+json --json-file-output=snyk-bom.cdx.json' },
            { title: 'Generate SPDX 2.3 SBOM', code: 'snyk sbom --format=spdx2.3+json --json-file-output=snyk-bom.spdx.json' },
            { title: 'Fail CI only on high+ severity', code: 'snyk test --severity-threshold=high --sarif-file-output=snyk-oss.sarif' },
        ],
        ciSnippet: `- name: Install Snyk CLI
  run: npm install -g snyk

- name: Run Snyk Open Source scan
  run: snyk test --sarif-file-output=snyk-oss.sarif || true
  env:
    SNYK_TOKEN: \${{ secrets.SNYK_TOKEN }}

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: snyk-oss
    path: snyk-oss.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Authentication required', solution: 'Run snyk auth to authenticate interactively, or set the SNYK_TOKEN environment variable. For CI, store the token as a secret and reference it with ${{ secrets.SNYK_TOKEN }}.' },
            { title: 'snyk test exits with code 1', solution: 'Add || true to prevent CI failure while still capturing output. Use --severity-threshold=high to only fail on high/critical vulnerabilities.' },
            { title: 'snyk sbom not available on free plan', solution: 'The snyk sbom command may require a paid plan. Alternatively, use snyk test --sarif-file-output for vulnerability results on the free tier.' },
        ],
    },

    {
        name: 'Black Duck',
        slug: 'blackduck',
        iconSlug: 'blackduck',
        type: 'saas',
        formats: ['CycloneDX', 'SPDX'],
        tagline: 'Enterprise SCA from Synopsys for open-source risk and licence management',
        description: 'Integrate Black Duck with Vulnesis. Use Synopsys Detect CLI to scan projects and export CycloneDX or SPDX SBOMs from the Black Duck platform for upload to Vulnesis.',
        keywords: 'Black Duck, Synopsys, SCA, CycloneDX, SPDX, SBOM, licence compliance, open-source risk, Vulnesis',
        docsUrl: 'https://documentation.blackduck.com/',
        overview: 'Black Duck (formerly Synopsys Black Duck) is an enterprise-grade SCA platform for organisations with complex open-source governance requirements. It provides deep scan capabilities including snippet-level matching to detect copied open-source code, binary analysis, and cryptography scanning. Synopsys Detect is the universal scanner that runs locally and uploads results to the Black Duck server. Black Duck generates CycloneDX (up to v1.6) and SPDX (v2.3) SBOMs.',
        whatItDoes: 'Synopsys Detect scans your project using multiple strategies (dependency analysis, snippet matching for copied code, and binary inspection), then uploads results to the Black Duck platform for licence and vulnerability analysis. SBOMs are exported from the Black Duck UI or REST API after scanning. Supports over 30 package managers and integrates with most CI/CD platforms.',
        prerequisites: [
            'Black Duck server access (cloud SaaS or on-premises)',
            'BLACKDUCK_URL and BLACKDUCK_API_TOKEN environment variables',
            'Java 11+ (Synopsys Detect is a Java application); or Docker to avoid Java install',
        ],
        saasExportSteps: [
            'Run Synopsys Detect: bash <(curl -s -L https://detect.synopsys.com/detect10.sh) --blackduck.url=$BLACKDUCK_URL --blackduck.api.token=$BLACKDUCK_API_TOKEN --detect.project.name=myproject',
            'Log in to the Black Duck UI.',
            'Navigate to your project → BOM → Export SBOM.',
            'Select CycloneDX (1.6) or SPDX (2.3) and download.',
            'Upload to Vulnesis: vulnesis upload --file blackduck-bom.cdx.json',
        ],
        saasExportCommand: `# Run Synopsys Detect (uploads to Black Duck platform)
bash <(curl -s -L https://detect.synopsys.com/detect10.sh) \\
  --blackduck.url="\${BLACKDUCK_URL}" \\
  --blackduck.api.token="\${BLACKDUCK_API_TOKEN}" \\
  --detect.project.name="myproject"

# Export CycloneDX SBOM via Black Duck REST API
curl -X GET \\
  -H "Authorization: Bearer \${BLACKDUCK_API_TOKEN}" \\
  "\${BLACKDUCK_URL}/api/projects/\${PROJECT_ID}/versions/\${VERSION_ID}/sbom?format=cyclonedx" \\
  -o blackduck-bom.cdx.json

vulnesis upload --file blackduck-bom.cdx.json`,
        sections: [
            {
                heading: 'Using the official GitHub Action',
                body: 'The Black Duck Security Scan GitHub Action simplifies CI integration. It runs Synopsys Detect, applies policies, and can upload findings to GitHub Advanced Security as SARIF.',
                code: `- name: Black Duck Security Scan
  uses: blackduck-inc/black-duck-security-scan@v2
  with:
    url: \${{ secrets.BLACKDUCK_URL }}
    api_token: \${{ secrets.BLACKDUCK_API_TOKEN }}
    github_token: \${{ secrets.GITHUB_TOKEN }}
    detect_scan_type: 'SCA'`,
                codeLanguage: 'yaml',
            },
        ],
        advancedCommands: [
            { title: 'Rapid scan (no upload to platform)', code: `bash <(curl -s -L https://detect.synopsys.com/detect10.sh) \\
  --blackduck.url="\${BLACKDUCK_URL}" \\
  --blackduck.api.token="\${BLACKDUCK_API_TOKEN}" \\
  --detect.scan.type=RAPID` },
        ],
        ciSnippet: `- name: Run Black Duck Detect
  uses: blackduck-inc/black-duck-security-scan@v2
  with:
    url: \${{ secrets.BLACKDUCK_URL }}
    api_token: \${{ secrets.BLACKDUCK_API_TOKEN }}
    github_token: \${{ secrets.GITHUB_TOKEN }}

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: blackduck
    path: blackduck-bom.cdx.json
    if-no-files-found: warn
  env:
    VULNESIS_API_KEY: \${{ secrets.VULNESIS_API_KEY }}`,
        troubleshooting: [
            { title: 'Detect fails with Java version error', solution: 'Synopsys Detect requires Java 11+. In CI, use actions/setup-java@v4 to install the correct version. Alternatively, run Detect via Docker: docker run --rm -v $(pwd):/repo synopsys/detect:latest.' },
            { title: 'SBOM export format not supported', solution: 'Black Duck supports CycloneDX 1.4/1.6 and SPDX 2.3/3.0. Ensure your Black Duck server is on a recent version (2025.x or later). Older versions may only support SPDX 2.2 and CycloneDX 1.4.' },
        ],
    },


    {
        name: 'Mend SCA',
        slug: 'mend-sca',
        iconSlug: 'mend',
        type: 'saas',
        formats: ['SARIF', 'CycloneDX', 'SPDX'],
        tagline: 'Enterprise SCA platform (formerly WhiteSource) with licence and policy enforcement',
        description: 'Integrate Mend SCA with Vulnesis. Use the Mend CLI to scan dependencies and export SARIF, CycloneDX, or SPDX SBOMs for centralised vulnerability management.',
        keywords: 'Mend, WhiteSource, SCA, dependency scanning, licence compliance, SARIF, CycloneDX, SPDX, Vulnesis',
        docsUrl: 'https://docs.mend.io/',
        overview: 'Mend (formerly WhiteSource) is an enterprise SCA platform with deep support for licence compliance, security policies, and open-source risk management. The Mend CLI (<code>mend dep</code>) provides a local scanning workflow that analyses direct and transitive dependencies, applies organisational policies, and exports results in SARIF, CycloneDX, and SPDX formats.',
        whatItDoes: "<code>mend dep</code> scans your project\'s dependency manifests and lockfiles, resolves transitive dependencies, and checks all components against Mend\'s vulnerability database and your organisation\'s licence policies. The <code>--format sarif</code> flag writes findings in SARIF v2.1.0. CycloneDX/SPDX SBOM export is available via the Mend platform UI or REST API.",
        prerequisites: [
            'Mend account (enterprise licence required for full features)',
            'MEND_EMAIL, MEND_USER_KEY, and MEND_URL environment variables (from Mend UI → Profile → API token)',
        ],
        saasExportSteps: [
            'Download the Mend CLI: curl -LJO https://downloads.mend.io/production/unified/latest/linux_amd64/mend && chmod +x mend && sudo mv mend /usr/local/bin/',
            'Set environment variables: MEND_EMAIL, MEND_USER_KEY, MEND_URL (e.g. https://saas.mend.io)',
            'Run SCA scan: mend dep --format sarif --filename dep-results.sarif',
            'For SBOM: navigate to the Mend dashboard → Projects → your project → Export → CycloneDX or SPDX.',
            'Upload to Vulnesis: vulnesis upload --file dep-results.sarif',
        ],
        saasExportCommand: `# SCA scan with SARIF output
mend dep --format sarif --filename dep-results.sarif

# Upload to Vulnesis
vulnesis upload --file dep-results.sarif`,
        advancedCommands: [
            { title: 'Include dev dependencies', code: 'mend dep --dev --format sarif --filename dep-results.sarif' },
            { title: 'Fail on policy violations', code: 'mend dep --fail-policy --format sarif --filename dep-results.sarif' },
        ],
        ciSnippet: `- name: Install Mend CLI
  run: |
    curl -LJO https://downloads.mend.io/production/unified/latest/linux_amd64/mend
    chmod +x mend && sudo mv mend /usr/local/bin/

- name: Run Mend SCA
  run: mend dep --format sarif --filename dep-results.sarif
  env:
    MEND_URL: https://saas.mend.io
    MEND_EMAIL: \${{ secrets.MEND_EMAIL }}
    MEND_USER_KEY: \${{ secrets.MEND_USER_KEY }}

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: mend-sca
    path: dep-results.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Authentication failed: MEND_USER_KEY not set', solution: 'Generate an API token from Mend UI → Profile → API access tokens. Set MEND_USER_KEY and MEND_EMAIL as environment variables.' },
            { title: 'SBOM export not available from CLI', solution: 'SBOM export in CycloneDX/SPDX is available from the Mend UI (Projects → Export) or via the Mend REST API.' },
        ],
    },


    {
        name: 'FOSSA',
        slug: 'fossa',
        iconSlug: 'fossa',
        type: 'saas',
        formats: ['CycloneDX', 'SPDX'],
        tagline: 'Open-source licence compliance and dependency analysis',
        description: 'Integrate FOSSA with Vulnesis. Use the FOSSA CLI to analyse dependencies, then export CycloneDX or SPDX SBOMs from the FOSSA dashboard for upload to Vulnesis.',
        keywords: 'FOSSA, licence compliance, SCA, CycloneDX, SPDX, SBOM, Vulnesis',
        docsUrl: 'https://docs.fossa.com/',
        overview: 'FOSSA is a commercial SCA platform focused on open-source licence compliance and vulnerability management. The FOSSA CLI scans project dependencies and uploads results to the FOSSA cloud for policy evaluation and SBOM generation. FOSSA supports npm, pip, Maven, Gradle, Go modules, Cargo, Ruby, and more. SBOMs can be exported in CycloneDX and SPDX formats from the FOSSA dashboard.',
        whatItDoes: '<code>fossa analyze</code> discovers all dependencies in your project and uploads them to the FOSSA platform. From the dashboard, you can review licence obligations, identify policy violations, and export CycloneDX or SPDX SBOMs for upload to Vulnesis. FOSSA supports customisable licence policies, attribution reports, and integration with Jira and Slack for workflow automation.',
        prerequisites: [
            'FOSSA account (free tier available at app.fossa.com)',
            'FOSSA_API_KEY environment variable (from FOSSA Settings → Integrations → API key)',
        ],
        saasExportSteps: [
            'Install the FOSSA CLI: curl -H "Cache-Control: no-cache" https://raw.githubusercontent.com/fossas/fossa-cli/master/install-latest.sh | bash',
            'Set your API key: export FOSSA_API_KEY=your-key',
            'Run analysis: fossa analyze',
            'Navigate to the FOSSA dashboard → Projects → your project → SBOM.',
            'Export in CycloneDX or SPDX format and download.',
            'Upload to Vulnesis: vulnesis upload --file fossa-sbom.cdx.json',
        ],
        saasExportCommand: `# Install FOSSA CLI
curl -H 'Cache-Control: no-cache' \
  https://raw.githubusercontent.com/fossas/fossa-cli/master/install-latest.sh | bash

# Run analysis (uploads to FOSSA platform)
fossa analyze

# Export SBOM via FOSSA API (requires project ID)
curl -s "https://app.fossa.com/api/projects/\${PROJECT_ID}/sbom?format=cyclonedx" \
  -H "Authorization: Bearer \${FOSSA_API_KEY}" \
  -o fossa-sbom.cdx.json

# Upload to Vulnesis
vulnesis upload --file fossa-sbom.cdx.json`,
        advancedCommands: [
            { title: 'Check for licence issues', code: 'fossa test' },
            { title: 'Scan specific directory', code: 'fossa analyze --branch main --revision HEAD ./src' },
        ],
        ciSnippet: `- name: Install FOSSA CLI
  run: |
    curl -H 'Cache-Control: no-cache' \
      https://raw.githubusercontent.com/fossas/fossa-cli/master/install-latest.sh | bash

- name: Run FOSSA analysis
  run: fossa analyze
  env:
    FOSSA_API_KEY: \${{ secrets.FOSSA_API_KEY }}

- name: Check for licence violations
  run: fossa test
  env:
    FOSSA_API_KEY: \${{ secrets.FOSSA_API_KEY }}`,
        troubleshooting: [
            { title: 'fossa analyze uploads nothing', solution: 'Ensure FOSSA_API_KEY is set correctly. The analyze command uploads to the FOSSA cloud; network access to app.fossa.com is required. Run fossa analyze --debug for verbose output.' },
            { title: 'SBOM export not available', solution: 'SBOM export requires a FOSSA Teams or Enterprise plan. On the free tier, use fossa test for licence compliance checks and export the dependency list as CSV from the dashboard.' },
        ],
    },


    {
        name: 'Endor Labs',
        slug: 'endorlabs',
        iconSlug: 'endorlabs',
        type: 'saas',
        formats: ['SARIF', 'CycloneDX'],
        tagline: 'Reachability-aware SCA that filters out 80%+ of CVE noise',
        description: 'Integrate Endor Labs with Vulnesis. Use endorctl to scan dependencies with reachability analysis, export SARIF findings, and upload to Vulnesis for centralised risk management.',
        keywords: 'Endor Labs, SCA, reachability analysis, SARIF, CycloneDX, dependency scanning, Vulnesis',
        docsUrl: 'https://docs.endorlabs.com/',
        overview: 'Endor Labs is an SCA platform built around <strong>reachability analysis</strong>: it determines which vulnerable functions in your dependencies are actually called by your code. This dramatically reduces CVE noise: instead of hundreds of raw CVE findings, Endor Labs surfaces only the vulnerabilities that can actually be reached from your codebase. The <code>endorctl</code> CLI scans projects and exports results in SARIF and CycloneDX formats.',
        whatItDoes: "<code>endorctl scan</code> analyses your project\'s dependency graph and pairs it with static analysis to determine call paths from your code to vulnerable functions in dependencies. Each finding includes the vulnerable function, the call chain showing how your code reaches it, and whether a fix is available. The <code>--sarif</code> flag exports results in SARIF v2.1.0 for Vulnesis.",
        prerequisites: [
            'Endor Labs account at app.endorlabs.com',
            'endorctl CLI installed',
            'ENDOR_NAMESPACE and ENDOR_API_CREDENTIALS_KEY environment variables',
        ],
        saasExportSteps: [
            'Install endorctl: curl -s https://api.endorlabs.com/download/latest/endorctl_linux_amd64 -o endorctl && chmod +x endorctl',
            'Authenticate: endorctl auth login or set ENDOR_NAMESPACE and API credentials as env vars.',
            'Scan your project: endorctl scan --as-default-branch --detached-ref-name main',
            'Export SARIF: endorctl api get-vulnerabilities --sarif > endorlabs.sarif',
            'Upload to Vulnesis: vulnesis upload --file endorlabs.sarif',
        ],
        saasExportCommand: `# Install endorctl
curl -s https://api.endorlabs.com/download/latest/endorctl_linux_amd64 \
  -o endorctl && chmod +x endorctl

# Scan project
./endorctl scan --namespace \${ENDOR_NAMESPACE} --as-default-branch

# Export findings as SARIF
./endorctl api get-vulnerabilities \
  --namespace \${ENDOR_NAMESPACE} \
  --sarif > endorlabs.sarif

# Upload to Vulnesis
vulnesis upload --file endorlabs.sarif`,
        ciSnippet: `- name: Install endorctl
  run: |
    curl -s https://api.endorlabs.com/download/latest/endorctl_linux_amd64 \
      -o endorctl && chmod +x endorctl

- name: Endor Labs scan
  run: |
    ./endorctl scan --namespace \${{ secrets.ENDOR_NAMESPACE }} --as-default-branch
    ./endorctl api get-vulnerabilities \
      --namespace \${{ secrets.ENDOR_NAMESPACE }} --sarif > endorlabs.sarif
  env:
    ENDOR_API_CREDENTIALS_KEY: \${{ secrets.ENDOR_API_KEY }}

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: endorlabs
    path: endorlabs.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Reachability analysis not available', solution: 'Reachability analysis requires source code access and supported build tools. Ensure the project is compiled/built before scanning so endorctl can analyse the call graph.' },
            { title: 'Authentication error', solution: 'Set ENDOR_NAMESPACE to your organisation namespace from the Endor Labs dashboard. Use endorctl auth login for interactive authentication or set API key environment variables for CI.' },
        ],
    },


    {
        name: 'Gemnasium / GitLab',
        slug: 'gemnasium',
        iconSlug: 'gitlab',
        type: 'saas',
        formats: ['CycloneDX'],
        tagline: 'GitLab built-in dependency scanning powered by the Gemnasium engine',
        description: 'Integrate GitLab Gemnasium dependency scanning with Vulnesis. Enable GitLab Dependency Scanning in CI/CD to generate CycloneDX SBOMs and upload artifacts to Vulnesis.',
        keywords: 'Gemnasium, GitLab, dependency scanning, SCA, CycloneDX, Vulnesis',
        docsUrl: 'https://docs.gitlab.com/user/application_security/dependency_scanning/',
        overview: 'GitLab Dependency Scanning (powered by the Gemnasium engine) is built into every GitLab project. When enabled in <code>.gitlab-ci.yml</code>, it automatically scans your dependency files and generates CycloneDX SBOMs as pipeline artifacts. No separate tooling is required; GitLab provides the scanner images. Results appear in the GitLab Security Dashboard and as pipeline artifacts downloadable for Vulnesis upload.',
        whatItDoes: "GitLab Dependency Scanning runs Gemnasium against your project\'s manifest and lockfiles, checking dependencies against the GitLab Advisory Database (derived from NVD, GitHub Advisories, and curated sources). Findings appear as pipeline artifacts in CycloneDX format. The <code>gl-sbom-*.cdx.json</code> artifact contains the full component inventory; <code>gl-dependency-scanning-report.json</code> contains vulnerability findings.",
        prerequisites: [
            'GitLab project (self-managed 14.0+ or GitLab.com)',
            'GitLab CI/CD enabled (.gitlab-ci.yml in repository root)',
            'For private groups: GitLab Ultimate for full Dependency Scanning features',
        ],
        saasExportSteps: [
            'Add the Dependency Scanning template to .gitlab-ci.yml.',
            'Push the change to trigger a CI pipeline.',
            'After the pipeline completes, navigate to Security → Dependency List to view findings.',
            'Download the CycloneDX artifact: Pipeline → Jobs → dependency_scanning → Download artifacts.',
            'Upload the CycloneDX file to Vulnesis: vulnesis upload --file gl-sbom-merged.cdx.json',
        ],
        saasExportCommand: `# .gitlab-ci.yml - enable Dependency Scanning
include:
  - template: Jobs/Dependency-Scanning.gitlab-ci.yml

# After pipeline: download artifact via GitLab API
curl -s --header "PRIVATE-TOKEN: \${GITLAB_TOKEN}" \
  "https://gitlab.com/api/v4/projects/\${PROJECT_ID}/jobs/artifacts/main/download?job=gemnasium-dependency_scanning" \
  -o gemnasium-artifacts.zip

unzip gemnasium-artifacts.zip
vulnesis upload --file gl-sbom-merged.cdx.json`,
        sections: [
            {
                heading: 'Adding Dependency Scanning to GitLab CI',
                body: 'Include the GitLab-provided Dependency Scanning template in your <code>.gitlab-ci.yml</code>. The template automatically detects your package managers and runs the appropriate Gemnasium scanners.',
                code: `# .gitlab-ci.yml
include:
  - template: Jobs/Dependency-Scanning.gitlab-ci.yml

# Optional: customise scanner behaviour
variables:
  DS_MAX_DEPTH: "5"
  GEMNASIUM_DB_LOCAL_PATH: ""`,
                codeLanguage: 'yaml',
                codeFilename: '.gitlab-ci.yml',
            },
        ],
        ciSnippet: `# In GitLab CI - no separate workflow needed; use template:
include:
  - template: Jobs/Dependency-Scanning.gitlab-ci.yml`,
        troubleshooting: [
            { title: 'No artifacts generated', solution: 'Dependency Scanning requires a package manager lockfile to be present in the repository. Ensure package-lock.json, Gemfile.lock, requirements.txt, or similar lockfiles are committed. GitLab auto-detects supported ecosystems from these files.' },
            { title: 'GitLab Ultimate required for all features', solution: 'Full Dependency Scanning including the vulnerability report in the MR and Security Dashboard requires GitLab Ultimate. Free and Premium tiers can still use the template and download CycloneDX artifacts.' },
        ],
    },


    {
        name: 'OWASP Dependency-Check',
        slug: 'owasp-dependency-check',
        iconSlug: 'owasp',
        type: 'cli',
        formats: ['SARIF', 'CycloneDX', 'JSON', 'XML'],
        tagline: "OWASP\'s free dependency vulnerability scanner with SARIF and CycloneDX output",
        description: 'Integrate OWASP Dependency-Check with Vulnesis. Scan project dependencies for known CVEs and export SARIF or CycloneDX reports for upload to Vulnesis.',
        keywords: 'OWASP, Dependency-Check, SCA, CVE, SARIF, CycloneDX, vulnerability scanner, Vulnesis',
        docsUrl: 'https://owasp.org/www-project-dependency-check/',
        repoUrl: 'https://github.com/jeremylong/DependencyCheck',
        installMethod: 'binary',
        installCommand: `# Download and extract the CLI distribution
VERSION=$(curl -s https://api.github.com/repos/jeremylong/DependencyCheck/releases/latest | grep '"tag_name"' | sed -E 's/.*"v([^"]+)".*/\\1/')
curl -L "https://github.com/jeremylong/DependencyCheck/releases/download/v\${VERSION}/dependency-check-\${VERSION}-release.zip" -o dc.zip
unzip dc.zip && rm dc.zip`,
        installNotes: 'OWASP Dependency-Check is a Java application distributed as a CLI ZIP. Extract and run <code>dependency-check.sh</code> (Linux/macOS) or <code>dependency-check.bat</code> (Windows). Requires Java 11+. The first run downloads the NVD vulnerability database (~250 MB), which is cached locally for subsequent runs. Set <code>NVD_API_KEY</code> to a free NVD API key to speed up database downloads (from https://nvd.nist.gov/developers/request-an-api-key).',
        scanCommand: `dependency-check/bin/dependency-check.sh \
  --scan . \
  --format SARIF \
  --out dependency-check.sarif \
  --enableRetired`,
        scanExplainer: 'The <code>--scan</code> flag specifies the directory to analyse. <code>--format SARIF</code> produces SARIF v2.1.0. <code>--out</code> sets the output file path. <code>--enableRetired</code> includes checks for components marked as retired/deprecated. Dependency-Check supports Java, .NET, JavaScript (package.json), Ruby (Gemfile.lock), Python (requirements.txt), Swift, Go, and more.',
        scanLanguage: 'bash',
        overview: 'OWASP Dependency-Check is a free, open-source SCA tool that detects publicly disclosed vulnerabilities in project dependencies. It correlates component identifiers (CPE, purl) against the National Vulnerability Database (NVD) and other sources including npm advisories, RetireJS, and the OSS Index. Dependency-Check can be run as a standalone CLI, Maven/Gradle plugin, Ant task, or Jenkins plugin.',
        whatItDoes: 'Dependency-Check analyses dependency manifests and binary files to extract component names and versions, then matches them against the NVD and supplementary databases. Each match produces a finding with the CVE ID, CVSS score, description, affected version range, and fix version. Output formats include SARIF, CycloneDX, JSON, XML, HTML, and CSV.',
        prerequisites: [
            'Java 11+ runtime',
            'Internet access for NVD database download (or pre-downloaded local mirror)',
            'Optional: NVD API key for faster database updates (free at nvd.nist.gov)',
        ],
        outputExplainer: 'SARIF output contains one result per CVE finding. Each result includes the CVE ID as the rule ID, CVSS severity level, the affected library with version, and the NVD description. CycloneDX output (<code>--format CycloneDX</code>) produces an SBOM listing all detected components; upload this to Vulnesis for inventory-based vulnerability tracking.',
        sections: [
            {
                heading: 'CycloneDX SBOM output',
                body: 'Use <code>--format CycloneDX</code> to generate a CycloneDX SBOM instead of (or in addition to) SARIF. This provides a complete component inventory that Vulnesis can analyse against its own vulnerability sources.',
                code: `# Generate both SARIF and CycloneDX in one run
dependency-check/bin/dependency-check.sh \
  --scan . \
  --format SARIF \
  --format CycloneDX \
  --out ./dc-reports/

# Upload SARIF to Vulnesis
vulnesis upload --file dc-reports/dependency-check.sarif`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Maven plugin', code: 'mvn org.owasp:dependency-check-maven:check -Dformat=SARIF' },
            { title: 'Gradle plugin', code: '# build.gradle: apply plugin: "org.owasp.dependencycheck"\n./gradlew dependencyCheckAnalyze' },
            { title: 'CycloneDX output', code: 'dependency-check/bin/dependency-check.sh --scan . --format CycloneDX --out dc.cdx.xml' },
            { title: 'Suppress false positives', code: '# Create suppression.xml for known FPs:\ndependency-check/bin/dependency-check.sh --scan . --format SARIF --suppression suppression.xml --out dc.sarif' },
        ],
        ciSnippet: `- name: Setup Java
  uses: actions/setup-java@v4
  with:
    java-version: '17'
    distribution: 'temurin'

- name: Download Dependency-Check
  run: |
    VERSION=$(curl -s https://api.github.com/repos/jeremylong/DependencyCheck/releases/latest | grep '"tag_name"' | sed -E 's/.*"v([^"]+)".*/\\1/')
    curl -L "https://github.com/jeremylong/DependencyCheck/releases/download/v\${VERSION}/dependency-check-\${VERSION}-release.zip" -o dc.zip
    unzip dc.zip

- name: Run Dependency-Check
  run: |
    dependency-check/bin/dependency-check.sh --scan . --format SARIF --out dc.sarif
  env:
    NVD_API_KEY: \${{ secrets.NVD_API_KEY }}

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: owasp-dependency-check
    path: dc.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'NVD database download fails or is slow', solution: 'Register for a free NVD API key at nvd.nist.gov/developers/request-an-api-key and set it as --nvdApiKey or the NVD_API_KEY env var. Without a key, downloads are rate-limited to 5 requests per 30 seconds.' },
            { title: 'CPE analysis failures for certain ecosystems', solution: 'Dependency-Check uses CPE matching which can produce false positives. Create a suppression.xml file to eliminate known FPs. The tool has known issues with some Node.js package names that collide with CPE entries.' },
            { title: 'Java heap space error on large projects', solution: 'Increase Java heap with: export JAVA_OPTS="-Xmx4g" before running the CLI. Large projects with thousands of dependencies require more memory.' },
        ],
    },

    {
        name: 'OSV Scanner',
        slug: 'osv-scanner',
        iconSlug: 'google',
        type: 'cli',
        formats: ['SARIF', 'CycloneDX'],
        tagline: 'Google open-source vulnerability scanner',
        description: 'Integrate OSV Scanner with Vulnesis. Scan dependencies against the OSV database with native SARIF and CycloneDX output.',
        keywords: 'OSV Scanner, Google, SCA, SARIF, CycloneDX, vulnerability, Vulnesis',
        docsUrl: 'https://google.github.io/osv-scanner/',
        repoUrl: 'https://github.com/google/osv-scanner',
        installMethod: 'go',
        installCommand: 'go install github.com/google/osv-scanner/v2/cmd/osv-scanner@latest',
        scanCommand: 'osv-scanner scan -r --format sarif --output osv.sarif .',
        scanLanguage: 'bash',
        overview: 'OSV Scanner is Google\'s open-source dependency vulnerability scanner. It checks your project\'s dependencies against the <strong>OSV (Open Source Vulnerabilities) database</strong>, a comprehensive, federated database that aggregates vulnerabilities from GitHub Advisory, PyPI, npm, crates.io, Go, NVD, and many ecosystem-specific sources. Unlike commercial SCA tools, OSV Scanner is completely free and the database is public.',
        whatItDoes: 'OSV Scanner discovers lockfiles in your project (<code>package-lock.json</code>, <code>go.sum</code>, <code>Pipfile.lock</code>, <code>Cargo.lock</code>, etc.), extracts dependency versions, and queries the OSV API for known vulnerabilities. It can also scan SBOMs (CycloneDX, SPDX) and Docker container images. The output includes CVE IDs, affected version ranges, and fixed versions when available.',
        prerequisites: [
            'Go toolchain (for go install)',
        ],
        installNotes: '<code>go install</code> is the recommended method. OSV Scanner is a single binary with no external dependencies.',
        scanExplainer: '<code>osv-scanner scan -r</code> recursively discovers lockfiles from the current directory. <code>--format sarif</code> produces SARIF v2.1.0. <code>--output</code> writes to a file. You can also point it at a specific lockfile with <code>--lockfile</code>.',
        outputExplainer: 'Each finding maps a package+version to an OSV vulnerability ID (which cross-references CVEs, GHSAs, etc.). The SARIF output includes severity, affected version range, fixed version, and a link to the OSV advisory. Vulnerabilities are deduplicated: if the same CVE appears in multiple advisories, OSV Scanner reports it once.',
        sections: [
            {
                heading: 'Scanning SBOMs and container images',
                body: 'OSV Scanner can scan existing SBOMs instead of discovering lockfiles. Use <code>--sbom</code> with a CycloneDX or SPDX file to check all components for known vulnerabilities. This integrates well with SBOM generators like <strong>Syft</strong> and <strong>Trivy</strong>: generate the SBOM once, then scan it against the OSV database as new vulnerabilities are disclosed.',
                code: `# Scan a CycloneDX SBOM
osv-scanner scan --sbom=bom.cdx.json --format sarif --output osv.sarif

# Scan an SPDX SBOM
osv-scanner scan --sbom=bom.spdx.json --format sarif --output osv.sarif

# Generate SBOM with Syft, then scan with OSV Scanner
syft scan dir:. -o cyclonedx-json=bom.cdx.json
osv-scanner scan --sbom=bom.cdx.json --format sarif --output osv.sarif`,
                codeLanguage: 'bash',
            },
            {
                heading: 'CycloneDX output for SBOM generation',
                body: 'OSV Scanner can produce <strong>CycloneDX 1.5</strong> output, effectively acting as an SBOM generator with vulnerability data embedded. This is useful when you need both an inventory of dependencies and their known vulnerabilities in a single artifact. The CycloneDX output includes component metadata, vulnerability references, and affected version ranges.',
                code: `# Generate a CycloneDX SBOM with vulnerability data
osv-scanner scan -r --format cyclonedx-1-5 --output osv.cdx.json .

# Scan a specific lockfile and produce CycloneDX
osv-scanner scan --lockfile=package-lock.json --format cyclonedx-1-5 --output osv.cdx.json`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'CycloneDX SBOM output', code: 'osv-scanner scan -r --format cyclonedx-1-5 --output osv.cdx.json .' },
            { title: 'Scan a specific lockfile', code: 'osv-scanner scan --lockfile=package-lock.json --format sarif --output osv.sarif' },
            { title: 'Scan an existing SBOM', code: 'osv-scanner scan --sbom=bom.cdx.json --format sarif --output osv.sarif' },
            { title: 'Markdown report', code: 'osv-scanner scan -r --format markdown --output osv-report.md .' },
        ],
        ciSnippet: `- name: Install OSV Scanner
  run: go install github.com/google/osv-scanner/v2/cmd/osv-scanner@latest
- name: Run OSV Scanner
  run: osv-scanner scan -r --format sarif --output osv.sarif .
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: osv-scanner
    path: osv.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'No vulnerabilities found', solution: 'OSV Scanner needs recognized lockfiles (package-lock.json, go.sum, etc.). Run with -r for recursive discovery.' },
            { title: 'Unsupported lockfile', solution: 'Check supported ecosystems at google.github.io/osv-scanner. Use --lockfile to specify the file explicitly.' },
        ],
    },


    {
        name: 'Dependabot',
        slug: 'dependabot',
        iconSlug: 'dependabot',
        type: 'saas',
        formats: ['SPDX', 'CycloneDX'],
        tagline: 'GitHub native dependency alerts and automated security PRs',
        description: 'Integrate Dependabot with Vulnesis by exporting your repository dependency graph SBOM from GitHub in SPDX format for centralised vulnerability management.',
        keywords: 'Dependabot, GitHub, SCA, SPDX, CycloneDX, dependency graph, SBOM, Vulnesis',
        docsUrl: 'https://docs.github.com/en/code-security/dependabot',
        overview: "Dependabot is GitHub\'s built-in dependency management service. It monitors your repository\'s dependency graph, built from your lockfiles and manifests, and opens pull requests to update vulnerable packages when patched versions are published. GitHub exposes your full dependency inventory as a downloadable SPDX 2.3 SBOM, which can be uploaded to Vulnesis for centralised tracking. There is nothing to install: Dependabot is enabled per-repository in GitHub Settings.",
        whatItDoes: "Dependabot does two distinct things: <strong>security alerts</strong> (notifying you when a dependency has a known CVE) and <strong>version updates</strong> (opening PRs to bump outdated packages). The dependency graph can be exported as an SPDX 2.3 SBOM via the GitHub REST API or gh CLI, giving you a portable bill of materials covering npm, pip, Maven, Gradle, Cargo, Go modules, NuGet, Composer, RubyGems, and more.",
        prerequisites: [
            'GitHub repository (public, or private with Dependency Graph enabled)',
            'Dependency Graph enabled: Settings → Code security → Dependency graph → Enable',
            'gh CLI installed (for programmatic SBOM export)',
        ],
        saasExportSteps: [
            'Enable the dependency graph: Settings → Code security → Dependency graph → Enable.',
            'Enable Dependabot alerts: Settings → Code security → Dependabot alerts → Enable.',
            'Export SBOM via GitHub UI: Insights → Dependency graph → Export SBOM (downloads SPDX JSON).',
            'Or export via gh CLI: gh api /repos/{owner}/{repo}/dependency-graph/sbom --jq .sbom > dependabot-sbom.spdx.json',
            'Upload to Vulnesis: vulnesis upload --file dependabot-sbom.spdx.json',
        ],
        saasExportCommand: `# Export SPDX SBOM using gh CLI
gh api /repos/{owner}/{repo}/dependency-graph/sbom \
  --jq '.sbom' > dependabot-sbom.spdx.json

# Upload to Vulnesis
vulnesis upload --file dependabot-sbom.spdx.json`,
        sections: [
            {
                heading: 'Automating SBOM export in CI',
                body: 'Schedule a GitHub Actions workflow to export your SBOM daily and upload it to Vulnesis, keeping your inventory current.',
                code: `name: Export SBOM to Vulnesis
on:
  schedule:
    - cron: '0 6 * * *'
  workflow_dispatch:
jobs:
  sbom-export:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - name: Export SBOM from dependency graph
        run: |
          gh api /repos/\${{ github.repository }}/dependency-graph/sbom \
            --jq '.sbom' > dependabot-sbom.spdx.json
        env:
          GH_TOKEN: \${{ secrets.GITHUB_TOKEN }}
      - name: Upload report
        uses: actions/upload-artifact@v6
        with:
          name: dependabot
          path: dependabot-sbom.spdx.json
          if-no-files-found: warn`,
                codeLanguage: 'yaml',
            },
        ],
        ciSnippet: `- name: Export Dependency Graph SBOM
  run: |
    gh api /repos/\${{ github.repository }}/dependency-graph/sbom \
      --jq '.sbom' > dependabot-sbom.spdx.json
  env:
    GH_TOKEN: \${{ secrets.GITHUB_TOKEN }}

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: dependabot
    path: dependabot-sbom.spdx.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Dependency graph SBOM returns 404', solution: 'The dependency graph must be enabled in repository settings. For private repos, it requires at least a GitHub Free plan. The API requires repository read access.' },
            { title: 'Dependabot alerts not appearing', solution: 'Ensure lockfiles are committed to the repository (package-lock.json, go.sum, Gemfile.lock, etc.). GitHub only detects ecosystems it recognises from your lockfiles.' },
        ],
    },


    {
        name: 'npm audit',
        slug: 'npm-audit',
        iconSlug: 'npm',
        type: 'cli',
        formats: ['JSON', 'SARIF'],
        tagline: 'Built-in npm dependency vulnerability auditing with zero install required',
        description: 'Integrate npm audit with Vulnesis. The built-in npm command audits your package.json and lockfile against the npm advisory database and converts JSON output to SARIF for upload.',
        keywords: 'npm audit, Node.js, SCA, dependency vulnerabilities, SARIF, JSON, Vulnesis',
        docsUrl: 'https://docs.npmjs.com/cli/v11/commands/npm-audit',
        repoUrl: 'https://github.com/npm/cli',
        installMethod: 'npx',
        installCommand: `# npm audit is built into npm - no separate install needed
npm --version   # verify npm is installed`,
        installNotes: '<code>npm audit</code> ships with every Node.js installation and requires no additional tooling. It reads <code>package.json</code> and <code>package-lock.json</code> to query the npm security advisory database. For SARIF output, use <code>npx npm-audit-sarif</code> to convert the JSON report.',
        scanCommand: `# Step 1 - produce JSON report
npm audit --json > npm-audit.json

# Step 2 - convert to SARIF for Vulnesis
npx npm-audit-sarif -i npm-audit.json -o npm-audit.sarif`,
        scanExplainer: '<code>npm audit --json</code> queries the npm advisory database for every package in your lockfile and outputs machine-readable JSON. The <code>npm-audit-sarif</code> converter wraps that JSON into SARIF v2.1.0 that Vulnesis can ingest. The <code>--audit-level</code> flag controls exit code thresholds for CI gating.',
        scanLanguage: 'bash',
        overview: "npm audit is a built-in npm command that checks your project\'s dependency tree against the npm advisory database. Unlike standalone SCA tools, it requires no installation; every project that uses npm already has it. It reads <code>package-lock.json</code> to build a complete picture of direct and transitive dependencies, then reports any packages with known CVEs.",
        whatItDoes: 'npm audit scans every package in your lockfile, not just direct dependencies, and matches them against known advisories. Each finding includes the package name, severity (critical/high/moderate/low), CVE or GHSA advisory ID, vulnerable version range, available fix, and dependency path. The <code>npm audit fix</code> command can automatically upgrade packages to patched versions.',
        prerequisites: [
            'Node.js 16+ (npm 8+ for lockfile v2 support)',
            'package-lock.json present (run npm install first if missing)',
        ],
        outputExplainer: 'The JSON output contains a <code>vulnerabilities</code> map keyed by package name. The SARIF conversion maps each advisory to a result with the rule ID set to the GHSA identifier. Use <code>--omit=dev</code> to exclude dev-dependency findings from production reports.',
        advancedCommands: [
            { title: 'Production dependencies only', code: 'npm audit --omit=dev --json > npm-audit.json' },
            { title: 'Convert JSON to SARIF', code: 'npx npm-audit-sarif -i npm-audit.json -o npm-audit.sarif' },
            { title: 'Fail CI on critical only', code: 'npm audit --audit-level=critical' },
        ],
        ciSnippet: `- name: Run npm audit
  run: |
    npm ci
    npm audit --json > npm-audit.json || true

- name: Convert to SARIF
  run: npx npm-audit-sarif -i npm-audit.json -o npm-audit.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: npm-audit
    path: npm-audit.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'npm audit exits with code 1', solution: 'Exit code 1 means vulnerabilities were found. Use --audit-level=critical to only fail on criticals, or append || true to prevent CI failure while still capturing output.' },
            { title: 'ENOLOCK: missing package-lock.json', solution: 'Run npm install to generate package-lock.json before running npm audit. For Yarn projects, use the Yarn CycloneDX plugin instead.' },
        ],
    },


    {
        name: 'Yarn CycloneDX',
        slug: 'yarn-cyclonedx',
        iconSlug: 'yarn',
        type: 'cli',
        formats: ['CycloneDX'],
        tagline: 'Official CycloneDX Yarn plugin for generating SBOM from Yarn Berry (v3/v4) projects',
        description: 'Integrate the CycloneDX Yarn plugin with Vulnesis. Generate a CycloneDX SBOM from your Yarn Berry workspace, then upload to Vulnesis for JavaScript supply-chain analysis.',
        keywords: 'CycloneDX, Yarn, Yarn Berry, SBOM, JavaScript, TypeScript, dependency scanning, Vulnesis',
        docsUrl: 'https://github.com/CycloneDX/cyclonedx-node-yarn',
        repoUrl: 'https://github.com/CycloneDX/cyclonedx-node-yarn',
        installMethod: 'npx',
        installCommand: `# Zero-install via yarn dlx (Yarn Berry v3/v4)
yarn dlx -q @cyclonedx/yarn-plugin-cyclonedx --help

# Or install the plugin permanently
yarn plugin import https://github.com/CycloneDX/cyclonedx-node-yarn/releases/latest/download/yarn-plugin-cyclonedx.cjs`,
        installNotes: 'This plugin targets <strong>Yarn Berry (v3 and v4)</strong>, not Yarn Classic (v1). Check your Yarn version with <code>yarn --version</code>. If you see v1.x, use <code>@cyclonedx/cyclonedx-npm</code> instead. For Yarn Berry, enable Corepack first: <code>corepack enable</code>.',
        scanCommand: `yarn dlx -q @cyclonedx/yarn-plugin-cyclonedx --output-format JSON --output-file bom.json`,
        scanExplainer: '<code>yarn dlx</code> runs the plugin without installing it globally. From a Yarn Berry workspace root, it reads the Yarn resolution data and generates a CycloneDX SBOM. <code>--output-format JSON</code> selects JSON output. Use <code>--omit dev</code> for production-only SBOMs.',
        scanLanguage: 'bash',
        overview: "The CycloneDX Yarn Plugin generates accurate SBOMs from Yarn Berry (v3/v4) workspaces. Yarn Berry\'s Plug\'n\'Play (PnP) module resolution differs from npm\'s node_modules, making npm-focused tools incomplete. This plugin integrates directly with Yarn\'s resolution APIs to produce a complete, deduplicated component inventory.",
        whatItDoes: 'The plugin reads your <code>yarn.lock</code> and workspace configuration, resolves all dependencies including workspace-hoisted packages, and emits a CycloneDX SBOM in XML or JSON format. Each component includes its purl (pkg:npm/...), version, integrity hash from yarn.lock, and licence from package.json.',
        prerequisites: [
            'Yarn Berry (v3 or v4)',
            'Node.js 18+',
            'yarn install must have been run (yarn.lock must exist)',
        ],
        advancedCommands: [
            { title: 'Omit dev dependencies', code: 'yarn dlx -q @cyclonedx/yarn-plugin-cyclonedx --omit dev --output-format JSON --output-file bom.json' },
            { title: 'After plugin import, run as Yarn command', code: 'yarn cyclonedx --output-format JSON --output-file bom.json' },
            { title: 'XML output', code: 'yarn dlx -q @cyclonedx/yarn-plugin-cyclonedx --output-format XML --output-file bom.xml' },
        ],
        ciSnippet: `- name: Enable Corepack
  run: corepack enable

- name: Install dependencies
  run: yarn install --immutable

- name: Generate CycloneDX SBOM
  run: yarn dlx -q @cyclonedx/yarn-plugin-cyclonedx --omit dev --output-format JSON --output-file bom.json

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: yarn-cyclonedx
    path: bom.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'yarn dlx fails with "Unsupported Yarn version"', solution: 'This plugin targets Yarn Berry (v3/v4). Run yarn --version; if you see v1.x, migrate to Yarn Berry (yarn set version stable) or use @cyclonedx/cyclonedx-npm with npx instead.' },
            { title: 'Missing packages in SBOM for monorepo workspaces', solution: 'Run yarn dlx from the workspace root (where package.json with workspaces: [...] is defined). Ensure yarn install --immutable has run and yarn.lock is fully resolved.' },
        ],
    },


    {
        name: 'cdxgen',
        slug: 'cdxgen',
        iconSlug: 'owasp',
        type: 'cli',
        formats: ['CycloneDX', 'SPDX'],
        tagline: "OWASP\'s universal CycloneDX SBOM generator supporting 20+ package managers",
        description: 'Generate CycloneDX or SPDX SBOMs for any project with cdxgen and upload to Vulnesis. Supports npm, pip, Maven, Gradle, Go modules, Cargo, NuGet, Composer, and 20+ more ecosystems.',
        keywords: 'cdxgen, OWASP, CycloneDX, SBOM, multi-language, Vulnesis',
        docsUrl: 'https://cyclonedx.github.io/cdxgen/',
        repoUrl: 'https://github.com/CycloneDX/cdxgen',
        installMethod: 'npx',
        installCommand: `# Zero-install - run directly with npx
npx @cyclonedx/cdxgen --version

# Or install globally
npm install -g @cyclonedx/cdxgen`,
        installNotes: '<code>@cyclonedx/cdxgen</code> is a Node.js CLI. Run it with <code>npx</code> for zero-install use in CI, or install globally. cdxgen auto-detects project types from manifest files (package.json, pom.xml, go.mod, requirements.txt, etc.); no configuration needed. For container image SBOMs, Docker must be running.',
        scanCommand: `npx @cyclonedx/cdxgen -o bom.json .`,
        scanExplainer: '<code>-o bom.json</code> writes the CycloneDX 1.6 SBOM to a file. cdxgen auto-detects the project type from the current directory. For specific project types, use <code>-t npm</code>, <code>-t python</code>, <code>-t java</code>, etc. The output is a CycloneDX JSON SBOM compatible with Vulnesis.',
        scanLanguage: 'bash',
        overview: 'cdxgen (formerly CycloneDX BOM Generator) is the OWASP-official universal SBOM generator supporting 20+ package managers and languages. It is one of the most comprehensive SBOM tools available, covering Node.js, Python, Java (Maven/Gradle/Ant), .NET, Go, Rust, PHP, Ruby, Swift, Kotlin, Scala, Dart, and more. cdxgen also supports container image SBOMs and cloud-native (Kubernetes, Helm) inventory.',
        whatItDoes: 'cdxgen analyses project manifests and lockfiles to extract component information (name, version, purl, hashes) and assembles a CycloneDX SBOM. It automatically detects multiple package managers in a single project (e.g., a monorepo with both npm and Maven modules). For Java projects, it can analyse compiled JARs. It also supports Reachables/Callables analysis for enhanced vulnerability relevance scoring.',
        prerequisites: [
            'Node.js 20+ (npm or npx)',
            'Supported package manager lock files in the target directory',
            'Docker (optional; only needed for container image SBOMs)',
        ],
        outputExplainer: 'The output <code>bom.json</code> is a CycloneDX 1.6 JSON SBOM. Each component includes its purl (pkg:npm/..., pkg:maven/..., etc.), version, hashes, and licence information. The dependencies section captures the full dependency graph. Upload <code>bom.json</code> directly to Vulnesis.',
        sections: [
            {
                heading: 'Scanning specific project types',
                body: 'cdxgen auto-detects project types, but you can specify <code>-t</code> to force a specific analyser. This is useful in CI pipelines where you want predictable behaviour.',
                code: `# Node.js project
npx @cyclonedx/cdxgen -t npm -o bom.json .

# Python project (pip)
npx @cyclonedx/cdxgen -t python -o bom.json .

# Java Maven project
npx @cyclonedx/cdxgen -t java -o bom.json .

# Go module
npx @cyclonedx/cdxgen -t go -o bom.json .

# Container image
npx @cyclonedx/cdxgen -t docker -o bom.json myimage:latest`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'SPDX JSON output', code: 'npx @cyclonedx/cdxgen --format spdx-json -o bom.spdx.json .' },
            { title: 'Recursive multi-module scan', code: 'npx @cyclonedx/cdxgen -r -o bom.json .' },
            { title: 'Container image SBOM', code: 'npx @cyclonedx/cdxgen -t docker -o bom.json myimage:latest' },
        ],
        ciSnippet: `- name: Generate SBOM with cdxgen
  run: npx @cyclonedx/cdxgen -o bom.json .

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: cdxgen
    path: bom.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Empty components array in SBOM', solution: 'Ensure lockfiles are present (package-lock.json, go.sum, etc.). cdxgen reads lockfiles for accurate component data. Run npm install / go mod download first if needed.' },
            { title: 'Wrong project type detected', solution: 'Specify -t explicitly: npx @cyclonedx/cdxgen -t npm -o bom.json . For mixed-language monorepos, run cdxgen from each service directory and merge with cyclonedx-cli.' },
        ],
    },


    {
        name: 'Sonatype Nexus IQ',
        slug: 'sonatype-nexus',
        iconSlug: 'sonatype',
        type: 'saas',
        formats: ['SARIF', 'CycloneDX', 'SPDX', 'JSON'],
        tagline: 'Enterprise SCA from Sonatype with component intelligence and policy automation',
        description: 'Integrate Sonatype Nexus IQ with Vulnesis. Use the Nexus IQ CLI to scan components and export findings in SARIF or CycloneDX format for upload to Vulnesis.',
        keywords: 'Sonatype, Nexus IQ, SCA, component intelligence, SARIF, CycloneDX, Vulnesis',
        docsUrl: 'https://help.sonatype.com/iqserver',
        overview: 'Sonatype Nexus IQ is an enterprise SCA platform that integrates component intelligence throughout the SDLC. The Nexus IQ CLI scans your project against the Sonatype OSS Index (free, 185M+ components) or your enterprise Nexus IQ Server for vulnerability and licence data. It supports Maven, Gradle, npm, PyPI, NuGet, RubyGems, Go, Cargo, and more.',
        whatItDoes: "Nexus IQ scans dependency manifests and lockfiles, correlates components against the Sonatype vulnerability database, applies your organisation\'s policy rules, and exports findings in multiple formats. SARIF output enables GitHub Code Scanning integration. CycloneDX SBOM export provides a portable component inventory. Policy violations (security, licence, architecture) are reported with remediation guidance.",
        prerequisites: [
            'Sonatype Nexus IQ Server or Nexus Lifecycle cloud account',
            'Nexus IQ CLI (nexus-iq-cli.jar) downloaded from Sonatype',
            'APPLICATION_ID configured in Nexus IQ for your project',
        ],
        saasExportSteps: [
            'Download the Nexus IQ CLI: curl -L https://download.sonatype.com/clm/scanner/nexus-iq-cli.jar -o nexus-iq-cli.jar',
            'Run a scan: java -jar nexus-iq-cli.jar -s $IQ_SERVER_URL -a $APPLICATION_ID .',
            'View results in the Nexus IQ Server UI.',
            'Export SARIF via the Nexus IQ REST API: GET /api/v2/reports/{reportId}/policy-violations?sarif=true',
            'Upload to Vulnesis: vulnesis upload --file nexus-iq.sarif',
        ],
        saasExportCommand: `# Download Nexus IQ CLI
curl -L https://download.sonatype.com/clm/scanner/nexus-iq-cli.jar -o nexus-iq-cli.jar

# Scan project (uploads to Nexus IQ Server)
java -jar nexus-iq-cli.jar \
  -s "\${IQ_SERVER_URL}" \
  -a "\${APPLICATION_ID}" \
  -u "\${IQ_USER}" -p "\${IQ_PASS}" \
  .

# Upload findings to Vulnesis
vulnesis upload --file nexus-iq-report.json`,
        ciSnippet: `- name: Setup Java
  uses: actions/setup-java@v4
  with:
    java-version: '17'
    distribution: 'temurin'

- name: Download Nexus IQ CLI
  run: curl -L https://download.sonatype.com/clm/scanner/nexus-iq-cli.jar -o nexus-iq-cli.jar

- name: Run Nexus IQ scan
  run: |
    java -jar nexus-iq-cli.jar -s "\$IQ_SERVER_URL" -a "\$APP_ID" .
  env:
    IQ_SERVER_URL: \${{ secrets.IQ_SERVER_URL }}
    APP_ID: \${{ secrets.NEXUS_APP_ID }}`,
        troubleshooting: [
            { title: 'Application ID not found', solution: 'Create the application in Nexus IQ Server UI before scanning. The APPLICATION_ID must match exactly (case-sensitive). Use the Nexus IQ REST API (GET /api/v2/applications) to list registered applications.' },
            { title: 'Policy violations fail the build', solution: "Configure your Nexus IQ policy to use \"warn\" action for findings you don\'t want to block CI. Adjust the --stage flag (develop/build/stage-release/release) to apply different policies at different pipeline stages." },
        ],
    },

    {
        name: 'Anchore Grype',
        slug: 'grype',
        iconSlug: 'anchore',
        type: 'cli',
        formats: ['SARIF', 'CycloneDX'],
        tagline: 'Vulnerability scanner for container images and filesystems',
        description: 'Integrate Grype with Vulnesis. Scan container images, directories, and SBOMs for known vulnerabilities.',
        keywords: 'Grype, Anchore, SCA, container, SARIF, CycloneDX, Vulnesis',
        docsUrl: 'https://github.com/anchore/grype',
        repoUrl: 'https://github.com/anchore/grype',
        installMethod: 'go',
        installCommand: 'go install github.com/anchore/grype/cmd/grype@latest',
        installNotes: 'The <code>go install</code> path is <code>github.com/anchore/grype/cmd/grype@latest</code>; note the <code>/cmd/grype</code> suffix. Installing the root module (<code>github.com/anchore/grype@latest</code>) fails because it does not contain a <code>main</code> package. Alternatively, use the official install script: <code>curl -sSfL https://get.anchore.io/grype | sh -s -- -b /usr/local/bin</code>.',
        scanCommand: 'grype dir:. -o sarif --file grype.sarif',
        scanExplainer: '<code>grype dir:.</code> scans the current directory; Grype detects lockfiles and manifests for supported ecosystems (npm, pip, Go, Cargo, Gem, Maven, NuGet, and more). <code>grype &lt;image&gt;</code> scans a container image by pulling and extracting its layers. <code>grype sbom:&lt;file&gt;</code> scans an existing SBOM (CycloneDX or SPDX). The <code>-o sarif</code> flag produces SARIF v2.1.0 output, and <code>--file</code> writes to a file instead of stdout.',
        scanLanguage: 'bash',
        overview: 'Grype is Anchore\'s open-source vulnerability scanner for container images and filesystems. It is designed to pair with <strong>Syft</strong> (Anchore\'s SBOM generator): Syft catalogues every package in your project or image, and Grype scans that catalogue for known vulnerabilities. Grype can also scan directories and container images directly without a pre-built SBOM, making it flexible for both local development and CI/CD pipelines.',
        whatItDoes: 'Grype matches packages against the <strong>Anchore vulnerability database</strong>, which aggregates data from the NVD, OS-specific security advisories (Debian, Ubuntu, Alpine, RHEL, etc.), and the GitHub Advisory Database. It works at the package level, identifying which specific dependency versions have known CVEs. Grype supports OS packages (<code>apt</code>, <code>rpm</code>, <code>apk</code>), language-level packages (<code>npm</code>, <code>pip</code>, <code>go</code>, <code>cargo</code>, <code>gem</code>, <code>maven</code>, <code>nuget</code>), and container image layers. Each match includes the CVE ID, severity (from CVSS scores), affected version range, and fixed version when available.',
        prerequisites: [
            'Go toolchain (for go install), or curl (for the install script)',
        ],
        outputExplainer: 'Each SARIF result maps a specific <strong>package + version</strong> to a CVE. The result includes the vulnerability ID (e.g., <code>CVE-2024-1234</code>), severity level (critical, high, medium, low, negligible), the package name and installed version, the fixed version if a patch exists, and the source advisory database. Use <code>--only-fixed</code> to filter the output to only vulnerabilities where a patched version is available; this is the most actionable view for developers.',
        sections: [
            {
                heading: 'Scanning SBOMs',
                body: 'Grype\'s most powerful workflow is scanning an SBOM generated by Syft. This separates the <em>cataloguing</em> step (which packages exist?) from the <em>matching</em> step (which packages are vulnerable?). Generate the SBOM once with Syft, then scan it repeatedly as the vulnerability database updates, without re-scanning the filesystem or image.',
                code: `# Generate SBOM with Syft
syft scan dir:. -o cyclonedx-json=bom.cdx.json

# Scan the SBOM with Grype
grype sbom:bom.cdx.json -o sarif --file grype.sarif

# Scan a container image SBOM
syft scan docker:myapp:latest -o cyclonedx-json=myapp-bom.cdx.json
grype sbom:myapp-bom.cdx.json -o sarif --file grype.sarif`,
                codeLanguage: 'bash',
            },
            {
                heading: 'Failing builds on severity',
                body: 'Use <code>--fail-on</code> to set a severity threshold that causes Grype to exit with a non-zero code. This is the primary mechanism for <strong>CI gating</strong>: block merges or deployments when critical or high-severity vulnerabilities are detected. Combine with <code>--only-fixed</code> to only fail on vulnerabilities that have patches available, avoiding noise from issues with no actionable fix.',
                code: `# Fail if any critical vulnerabilities are found
grype dir:. --fail-on critical -o sarif --file grype.sarif

# Fail on high+ severity, but only if a fix exists
grype dir:. --fail-on high --only-fixed -o sarif --file grype.sarif

# In CI - gate on critical, report everything
grype dir:. --fail-on critical -o sarif --file grype.sarif
echo "Grype exited with code $?"`,
                codeLanguage: 'bash',
            },
            {
                heading: 'Database management',
                body: 'Grype uses a local vulnerability database that is downloaded on first run and updated automatically. In air-gapped or CI environments where network access is restricted, you can manage the database manually. The database is cached in <code>~/.cache/grype/db/</code> by default.',
                code: `# Check database status
grype db status

# Manually update the database
grype db update

# Use a specific database archive (for offline/air-gapped environments)
GRYPE_DB_CACHE_DIR=/path/to/db grype dir:. -o sarif --file grype.sarif

# List available database versions
grype db list`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Scan a container image', code: 'grype docker:myimage:latest -o sarif --file grype.sarif' },
            { title: 'Scan an SBOM', code: 'grype sbom:bom.cdx.json -o sarif --file grype.sarif' },
            { title: 'Fail on high severity', code: 'grype dir:. -o sarif --file grype.sarif --fail-on high' },
            { title: 'Show only fixed vulnerabilities', code: 'grype dir:. -o sarif --file grype.sarif --only-fixed' },
            { title: 'CycloneDX output', code: 'grype dir:. -o cyclonedx-json --file grype.cdx.json' },
        ],
        ciSnippet: `- name: Install Grype
  run: |
    curl -sSfL https://get.anchore.io/grype | sh -s -- -b /usr/local/bin
- name: Run Grype
  run: grype dir:. -o sarif --file grype.sarif --fail-on high
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: grype
    path: grype.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Database update failed', solution: 'Run grype db update manually. Check network connectivity to the Anchore vulnerability database.' },
            { title: 'Scan is slow', solution: 'Use --by-cve to deduplicate findings by CVE. Large images take longer; consider scanning the SBOM instead.' },
            { title: 'go install path', solution: 'The correct path is github.com/anchore/grype/cmd/grype@latest (with /cmd/grype). The root module does not contain a main package.' },
        ],
    },

    {
        name: 'Anchore Syft',
        slug: 'syft',
        iconSlug: 'anchore',
        type: 'cli',
        formats: ['CycloneDX', 'SPDX'],
        tagline: 'SBOM generator for container images and filesystems',
        description: 'Generate CycloneDX and SPDX SBOMs with Syft and upload to Vulnesis for dependency tracking and vulnerability analysis.',
        keywords: 'Syft, Anchore, SBOM, CycloneDX, SPDX, container, Vulnesis',
        docsUrl: 'https://github.com/anchore/syft',
        repoUrl: 'https://github.com/anchore/syft',
        installMethod: 'go',
        installCommand: 'go install github.com/anchore/syft/cmd/syft@latest',
        scanCommand: 'syft scan dir:. -o cyclonedx-json=bom.cdx.json',
        scanLanguage: 'bash',
        overview: 'Syft is Anchore\'s <strong>SBOM generator</strong> for container images, filesystems, and archives. It identifies packages from 30+ ecosystems and outputs CycloneDX and SPDX SBOMs. Designed to pair with Grype: Syft generates the SBOM, Grype scans it.',
        whatItDoes: 'Syft inspects filesystem or container layers to discover packages and versions. Supports OS packages (apt, rpm, apk), language packages (node_modules, site-packages, go.sum), and binaries. Output formats: CycloneDX JSON/XML, SPDX JSON/Tag-Value, Syft JSON.',
        advancedCommands: [
            { title: 'SPDX output', code: 'syft scan dir:. -o spdx-json=bom.spdx.json' },
            { title: 'Scan container image', code: 'syft scan docker:myimage:latest -o cyclonedx-json=bom.cdx.json' },
            { title: 'Multiple formats at once', code: 'syft scan dir:. -o cyclonedx-json=bom.cdx.json -o spdx-json=bom.spdx.json' },
            { title: 'Scan OCI archive', code: 'syft scan oci-archive:image.tar -o cyclonedx-json=bom.cdx.json' },
        ],
        ciSnippet: `- name: Install Syft
  run: |
    curl -sSfL https://get.anchore.io/syft | sh -s -- -b /usr/local/bin
- name: Generate SBOM
  run: syft scan dir:. -o cyclonedx-json=bom.cdx.json
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: syft
    path: bom.cdx.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'go install path', solution: 'The correct path is github.com/anchore/syft/cmd/syft@latest (with /cmd/syft).' },
            { title: 'No packages detected', solution: 'Syft discovers packages from lockfiles and package manifests. Ensure your project has a recognized dependency file.' },
        ],
    },


    {
        name: 'JFrog Xray',
        slug: 'jfrog-xray',
        iconSlug: 'jfrog',
        type: 'saas',
        formats: ['JSON', 'SARIF', 'CycloneDX', 'SPDX'],
        tagline: 'Universal artefact security scanning with JFrog CLI for audit and SBOM export',
        description: 'Integrate JFrog Xray with Vulnesis. Use the JFrog CLI jf audit command to scan your project dependencies and export results as JSON or SARIF for upload to Vulnesis.',
        keywords: 'JFrog, Xray, SCA, SBOM, artefact scanning, JFrog CLI, JSON, SARIF, Vulnesis',
        docsUrl: 'https://jfrog.com/help/r/jfrog-security-user-guide/developers/cli/scan-your-source-code',
        overview: "JFrog Xray is the security scanning engine integrated into the JFrog Platform (Artifactory). It provides continuous scanning of artefacts, containers, and source code dependencies for CVEs, licence violations, and operational risks. The <code>jf audit</code> CLI command scans project dependencies using local package manager manifests and checks them against Xray\'s vulnerability database, JFrog Research findings, and VulnDB.",
        whatItDoes: '<code>jf audit</code> scans npm, pip, Maven, Gradle, Go modules, NuGet, Yarn, and more. Results include CVEs with CVSS scores, JFrog Research severity context (Applicability, Not Applicable, Undetermined) to reduce false positives, and licence compliance information. Results are in JSON format (most complete) or SARIF (for GitHub Code Scanning).',
        prerequisites: [
            'JFrog CLI installed: curl -fL https://install-cli.jfrog.io | sh',
            'JFrog Platform instance with Xray enabled (cloud or self-hosted)',
            'JFROG_ACCESS_TOKEN or username/password configured',
        ],
        saasExportSteps: [
            'Install JFrog CLI: curl -fL https://install-cli.jfrog.io | sh',
            'Configure: jf config add --url https://your-instance.jfrog.io --access-token $JFROG_TOKEN --interactive=false',
            'Run audit: jf audit --format json > xray-audit.json',
            'For SARIF: jf audit --format sarif > xray-audit.sarif',
            'Upload to Vulnesis: vulnesis upload --file xray-audit.json',
        ],
        saasExportCommand: `# Install and configure JFrog CLI
curl -fL https://install-cli.jfrog.io | sh
jf config add ci \
  --url https://your.jfrog.io \
  --access-token "\${JFROG_TOKEN}" \
  --interactive=false

# Audit project dependencies (JSON output - most complete)
jf audit --format json 2>/dev/null > xray-audit.json

# SARIF output for GitHub Code Scanning
jf audit --format sarif > xray-audit.sarif

# Upload to Vulnesis
vulnesis upload --file xray-audit.json`,
        ciSnippet: `- name: Install JFrog CLI
  run: curl -fL https://install-cli.jfrog.io | sh

- name: Configure JFrog CLI
  env:
    JFROG_TOKEN: \${{ secrets.JFROG_TOKEN }}
    JFROG_URL: \${{ secrets.JFROG_URL }}
  run: jf config add ci --url "\$JFROG_URL" --access-token "\$JFROG_TOKEN" --interactive=false

- name: Run Xray audit
  run: jf audit --format json > xray-audit.json

- name: Upload to Vulnesis
  run: vulnesis upload --file xray-audit.json`,
        troubleshooting: [
            { title: 'jf audit returns "Xray is not enabled"', solution: 'Xray must be licensed and enabled on your JFrog Platform instance. Verify under Administration → Xray → Settings. The jf CLI user must have Xray View permissions.' },
            { title: 'SARIF format missing licence data', solution: 'The JFrog CLI SARIF format omits licence compliance data and JFrog Research details that appear in JSON format. Use --format json for complete vulnerability context when uploading to Vulnesis.' },
        ],
    },


    {
        name: 'OSS Review Toolkit',
        slug: 'oss-review-toolkit',
        iconSlug: 'ossreviewtoolkit',
        type: 'cli',
        formats: ['SARIF', 'CycloneDX', 'SPDX', 'JSON'],
        tagline: 'Automated open-source compliance suite covering analysis, scanning, evaluation, and reporting',
        description: 'Integrate the OSS Review Toolkit (ORT) with Vulnesis. Run the ORT pipeline to analyse dependencies, scan licences, and export results as CycloneDX or SPDX SBOM for Vulnesis upload.',
        keywords: 'ORT, OSS Review Toolkit, SCA, licence compliance, SBOM, CycloneDX, SPDX, Vulnesis',
        docsUrl: 'https://oss-review-toolkit.org/ort/',
        repoUrl: 'https://github.com/oss-review-toolkit/ort',
        installMethod: 'docker',
        installCommand: `# Docker (recommended)
docker pull ghcr.io/oss-review-toolkit/ort

# Or via Homebrew
brew install oss-review-toolkit`,
        installNotes: 'ORT is a Java-based CLI distributed as a ZIP or Docker image. The Docker image is the easiest way to run ORT. The full ORT pipeline involves four stages: <strong>analyze</strong> (dependency graph), <strong>scan</strong> (licence detection), <strong>evaluate</strong> (policy checks), and <strong>report</strong> (output generation).',
        scanCommand: `# Step 1: Analyse dependencies
docker run --rm -v $(pwd):/project ghcr.io/oss-review-toolkit/ort \
  --info analyze -f JSON -i /project -o /project/.ort/analyzer

# Step 2: Generate CycloneDX SBOM report
docker run --rm -v $(pwd):/project ghcr.io/oss-review-toolkit/ort \
  --info report -f CycloneDx \
  -i /project/.ort/analyzer/analyzer-result.json \
  -o /project/.ort/reports`,
        scanExplainer: 'The ORT pipeline runs in stages. <code>analyze</code> discovers all package managers and resolves the full dependency tree. <code>report</code> generates output in multiple formats including CycloneDX, SPDX, SARIF, and HTML. The optional <code>scan</code> stage runs ScanCode for licence detection. Upload the generated CycloneDX SBOM to Vulnesis.',
        scanLanguage: 'bash',
        overview: 'The OSS Review Toolkit (ORT) is a comprehensive open-source compliance automation suite that automates the entire OSS compliance workflow. It supports dependency analysis across 20+ package managers, source code licence scanning, policy evaluation, and multi-format report generation. ORT is widely used by automotive, semiconductor, and enterprise organisations for deep licence compliance documentation.',
        whatItDoes: 'ORT produces a complete audit trail: the analyzer result (dependency tree with declared licences), scanner result (detected licence findings per file), evaluator result (policy violation list), and reports in standard formats. The CycloneDX reporter produces SBOM-format output; the SARIF reporter converts policy violations to SARIF for security platform integration.',
        prerequisites: [
            'Docker (or Java 11+ for bare-metal installation)',
            'Package manager CLIs installed for your project languages',
        ],
        advancedCommands: [
            { title: 'SPDX SBOM output', code: 'docker run --rm -v $(pwd):/project ghcr.io/oss-review-toolkit/ort report -f Spdx -i /project/.ort/analyzer/analyzer-result.json -o /project/.ort/spdx' },
            { title: 'SARIF output for policy violations', code: 'docker run --rm -v $(pwd):/project ghcr.io/oss-review-toolkit/ort report -f Sarif -i /project/.ort/evaluator/evaluation-result.json -o /project/.ort/sarif' },
        ],
        ciSnippet: `- name: Run ORT analyze
  run: |
    docker run --rm -v \$PWD:/project ghcr.io/oss-review-toolkit/ort \
      analyze -f JSON -i /project -o /project/.ort/analyzer

- name: Generate CycloneDX SBOM
  run: |
    docker run --rm -v \$PWD:/project ghcr.io/oss-review-toolkit/ort \
      report -f CycloneDx \
      -i /project/.ort/analyzer/analyzer-result.json \
      -o /project/.ort/reports

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: oss-review-toolkit
    path: .ort/reports/bom.cyclonedx.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Analyzer fails to detect package manager', solution: 'ORT detects package managers from manifest files in the project root. Ensure package manifests (package.json, pom.xml, Cargo.toml) are present. Use --analyzer-options "PackageManager=Gradle" to force a specific one.' },
            { title: 'Scanner stage very slow on large projects', solution: 'Use --skip-excluded to skip packages not covered by policy. Configure a ScanCode result cache (ScanResultsStorage) to avoid rescanning unchanged packages. Consider using only the analyzer and ClearlyDefined advisor for licence data instead of local scanning.' },
        ],
    },


    {
        name: 'ScanCode Toolkit',
        slug: 'scancode',
        iconSlug: 'scancode',
        type: 'cli',
        formats: ['CycloneDX', 'SPDX', 'JSON'],
        tagline: 'Best-in-class open-source licence, copyright, and package origin scanner',
        description: 'Integrate ScanCode Toolkit with Vulnesis. Scan your codebase for licences, copyrights, and package metadata using ScanCode via uv, then upload the CycloneDX or SPDX SBOM to Vulnesis.',
        keywords: 'ScanCode, licence scanning, copyright detection, SPDX, CycloneDX, SBOM, AboutCode, Vulnesis',
        docsUrl: 'https://scancode-toolkit.readthedocs.io/',
        repoUrl: 'https://github.com/aboutcode-org/scancode-toolkit',
        installMethod: 'uv',
        installCommand: `# Recommended: run without global install
uv run --with scancode-toolkit scancode --version

# Or install globally
pip install scancode-toolkit`,
        installNotes: 'ScanCode Toolkit is a Python package. The <code>uv run --with</code> approach creates a temporary virtual environment for each run. ScanCode requires Python 3.9+ and performs full text comparison of licence texts (not just pattern matching), making it the reference tool for accurate licence detection.',
        scanCommand: `uv run --with scancode-toolkit scancode \
  --license --copyright --package \
  --cyclonedx scan-bom.cdx.json .`,
        scanExplainer: '<code>--license</code> enables licence detection, <code>--copyright</code> detects copyright statements, and <code>--package</code> detects package manifests. <code>--cyclonedx</code> writes a CycloneDX SBOM. Use <code>-n 4</code> for parallel workers. Replace <code>.</code> with a specific directory.',
        scanLanguage: 'bash',
        overview: "ScanCode Toolkit by AboutCode.org is the reference standard for open-source licence and copyright detection. It performs full-text comparison of file contents against a database of 1,600+ SPDX licence texts, copyright statement patterns, and package manifest formats. ScanCode is the scanner underlying ClearlyDefined\'s harvesting pipeline and is widely used by the Eclipse Foundation and Linux Foundation.",
        whatItDoes: 'ScanCode scans source code, binaries, and archives to detect: licence texts, licence notices, copyright statements, author information, package manifests (pyproject.toml, package.json, pom.xml, etc.), and dependency declarations. Output formats include JSON, YAML, HTML, CycloneDX SBOM, and SPDX SBOM.',
        prerequisites: [
            'Python 3.9+',
            'uv or pip for installation',
        ],
        outputExplainer: 'The CycloneDX SBOM (<code>scan-bom.cdx.json</code>) contains a components array with each detected package. Each component includes its purl, version, hashes, and SPDX licence expression. Upload the CycloneDX SBOM directly to Vulnesis.',
        advancedCommands: [
            { title: 'SPDX JSON output', code: 'uv run --with scancode-toolkit scancode --license --copyright --package --spdx-rdf scan.spdx.rdf .' },
            { title: 'Parallel workers', code: 'uv run --with scancode-toolkit scancode --license --copyright -n 8 --cyclonedx bom.cdx.json .' },
            { title: 'JSON output for scripting', code: 'uv run --with scancode-toolkit scancode --license --copyright --json-pp results.json .' },
        ],
        ciSnippet: `- name: Install uv
  run: curl -LsSf https://astral.sh/uv/install.sh | sh

- name: Run ScanCode
  run: uv run --with scancode-toolkit scancode --license --copyright --package --cyclonedx bom.cdx.json .

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: scancode
    path: bom.cdx.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Scan takes many hours on large codebase', solution: 'Use -n $(nproc) to parallelise. Exclude generated files with --exclude "vendor/**" --exclude "node_modules/**". Use --only-findings to skip files with no detections.' },
            { title: 'Low licence confidence scores', solution: 'Use --license-score 75 to set a minimum confidence threshold. Low-score matches often occur in README files or test fixtures with partial licence text.' },
        ],
    },


    {
        name: 'FOSSology',
        slug: 'fossology',
        iconSlug: 'fossology',
        type: 'cli',
        formats: ['SPDX', 'CycloneDX', 'JSON', 'CSV'],
        tagline: 'Open-source licence compliance server with Docker deployment and REST API for SBOM export',
        description: 'Integrate FOSSology with Vulnesis. Deploy FOSSology via Docker Compose, upload source archives, run licence scans, and export SPDX or CycloneDX SBOMs via the REST API for Vulnesis ingestion.',
        keywords: 'FOSSology, licence compliance, SPDX, CycloneDX, Docker, REST API, SBOM, Vulnesis',
        docsUrl: 'https://www.fossology.org/',
        repoUrl: 'https://github.com/fossology/fossology',
        installMethod: 'docker',
        installCommand: `# Docker Compose (recommended)
git clone https://github.com/fossology/fossology
cd fossology
docker compose up -d
# UI available at http://localhost:8081 (fossy/fossy)`,
        installNotes: 'FOSSology deploys as a three-service Docker Compose stack: the web UI (PHP/Apache), the scheduler daemon (analysis tasks), and PostgreSQL. The REST API is available at <code>/api/v2/</code>; authentication uses Bearer tokens. The FOSSology scheduler must be running for analysis tasks to execute.',
        scanCommand: `# Authenticate and get API token
FOSSOLOGY_URL="http://localhost:8081"
TOKEN=$(curl -s -X POST "$FOSSOLOGY_URL/api/v2/tokens" \
  -H "Content-Type: application/json" \
  -d '{"username":"fossy","password":"fossy","token_name":"ci","token_scope":"write","token_expire":"2025-12-31"}' \
  | jq -r '.Authorization')

# Upload source archive
UPLOAD_ID=$(curl -s -X POST "$FOSSOLOGY_URL/api/v2/uploads" \
  -H "Authorization: Bearer $TOKEN" \
  -F "fileInput=@my-project.tar.gz" \
  -F "folderId=1" | jq -r '.message')

echo "Upload ID: $UPLOAD_ID - wait for analysis, then export CycloneDX SBOM"`,
        scanExplainer: "FOSSology\'s workflow is: upload source archive → schedule scan agents (Nomos licence scanner, Monk copyright detector, OJO SPDX identifier scanner) → review findings in UI → generate and download SBOM report. The REST API covers all steps programmatically.",
        scanLanguage: 'bash',
        overview: "FOSSology is an open-source licence compliance platform maintained as a community project. It provides a web-based workflow for uploading source packages, running multiple licence scanning agents, reviewing findings, applying clearings, and generating compliance reports. The REST API enables CI/CD integration for automated upload, scanning, status polling, and report download.",
        whatItDoes: "FOSSology\'s scanning agents detect licences from text, SPDX identifiers, copyright notices, and import statements. Multiple agents run in parallel and results are consolidated in the FOSSology database. Compliance engineers review detections, add clearing decisions, and export professional-grade SPDX or CycloneDX SBOMs.",
        prerequisites: [
            'Docker and Docker Compose',
            'Minimum 4 GB RAM for the Docker stack',
            'Source archive or directory to scan',
        ],
        advancedCommands: [
            { title: 'Export CycloneDX SBOM via API', code: `curl -s -X GET "$FOSSOLOGY_URL/api/v2/report" \
  -H "Authorization: Bearer $TOKEN" \
  -G --data-urlencode "uploadId=$UPLOAD_ID" \
  --data-urlencode "reportFormat=CycloneDX" > fossology-sbom.cdx.json` },
            { title: 'Export SPDX JSON via API', code: `curl -s -X GET "$FOSSOLOGY_URL/api/v2/report" \
  -H "Authorization: Bearer $TOKEN" \
  -G --data-urlencode "uploadId=$UPLOAD_ID" \
  --data-urlencode "reportFormat=SPDX_JSON" > fossology-sbom.spdx.json` },
        ],
        ciSnippet: `- name: Start FOSSology
  run: |
    git clone --depth=1 https://github.com/fossology/fossology
    cd fossology && docker compose up -d
    sleep 30

- name: Upload and scan
  run: |
    TOKEN=$(curl -s -X POST "http://localhost:8081/api/v2/tokens" \
      -H "Content-Type: application/json" \
      -d '{"username":"fossy","password":"fossy","token_name":"ci","token_scope":"write","token_expire":"2026-01-01"}' \
      | jq -r '.Authorization')
    UPLOAD_ID=$(curl -s -X POST "http://localhost:8081/api/v2/uploads" \
      -H "Authorization: Bearer $TOKEN" \
      -F "fileInput=@project.tar.gz" -F "folderId=1" | jq -r '.message')
    echo "UPLOAD_ID=$UPLOAD_ID" >> $GITHUB_ENV`,
        troubleshooting: [
            { title: 'Scheduler daemon not processing uploads', solution: 'Check scheduler logs: docker compose logs scheduler. Restart with docker compose restart scheduler. Ensure PostgreSQL is fully ready before scheduler starts.' },
            { title: 'REST API returns 401', solution: 'FOSSology v3.11+ uses token-based authentication via /api/v2/tokens. The token is returned in the Authorization field; prepend "Bearer " when using it in subsequent headers. Tokens expire on the token_expire date.' },
        ],
    },


    {
        name: 'Amazon Inspector',
        slug: 'amazon-inspector',
        iconSlug: 'amazoninspector',
        type: 'saas',
        formats: ['CycloneDX', 'SPDX', 'JSON'],
        tagline: 'AWS native vulnerability scanning for EC2, Lambda, and container images',
        description: 'Integrate Amazon Inspector with Vulnesis. Export vulnerability findings and SBOMs from Amazon Inspector via the AWS CLI or SBOM export feature for upload to Vulnesis.',
        keywords: 'Amazon Inspector, AWS, SCA, container, Lambda, EC2, CycloneDX, SPDX, Vulnesis',
        docsUrl: 'https://docs.aws.amazon.com/inspector/',
        overview: "Amazon Inspector is AWS\'s automated vulnerability management service that continuously scans EC2 instances, container images in ECR, and Lambda functions for software vulnerabilities and unintended network exposure. Inspector automatically generates CycloneDX SBOMs for scanned container images. Findings are accessible via the AWS Console, CLI, and API.",
        whatItDoes: 'Inspector automatically discovers and scans workloads in your AWS account, correlating findings against the Amazon Inspector vulnerability intelligence database. Container image SBOMs (CycloneDX) can be exported from Inspector. Findings include CVE IDs, CVSS scores, affected package versions, and fix versions. Inspector integrates with AWS Security Hub for centralized findings management.',
        prerequisites: [
            'AWS account with Amazon Inspector enabled',
            'AWS CLI configured with appropriate IAM permissions',
            'Inspector scanning enabled for EC2, ECR, or Lambda',
        ],
        saasExportSteps: [
            'Enable Amazon Inspector in your AWS account (Inspector → Enable).',
            'For SBOM export: select a container image in Inspector → SBOM → Export.',
            'Or use the AWS CLI: aws inspector2 create-sbom-export --resource-filter-criteria ... --report-format CYCLONEDX_1_4',
            'Download the exported SBOM from the S3 path provided.',
            'Upload to Vulnesis: vulnesis upload --file inspector-sbom.cdx.json',
        ],
        saasExportCommand: `# Export SBOM for a specific ECR image
aws inspector2 create-sbom-export \
  --resource-filter-criteria '{"ecrImageTags":[{"comparison":"EQUALS","value":"latest"}]}' \
  --report-format CYCLONEDX_1_4 \
  --s3-destination '{"bucketName":"my-bucket","keyPrefix":"sboms/"}'

# Export vulnerability findings as JSON
aws inspector2 list-findings \
  --filter-criteria '{"findingStatus":[{"comparison":"EQUALS","value":"ACTIVE"}]}' \
  --output json > inspector-findings.json

# Upload to Vulnesis
vulnesis upload --file inspector-findings.json`,
        ciSnippet: `- name: Configure AWS credentials
  uses: aws-actions/configure-aws-credentials@v4
  with:
    role-to-assume: arn:aws:iam::ACCOUNT:role/InspectorRead
    aws-region: us-east-1

- name: Export Inspector SBOM
  run: |
    EXPORT_ID=$(aws inspector2 create-sbom-export \
      --resource-filter-criteria '{}' \
      --report-format CYCLONEDX_1_4 \
      --s3-destination "{\"bucketName\":\"$BUCKET\",\"keyPrefix\":\"sboms/\"}" \
      --query 'reportId' --output text)
    echo "Export started: $EXPORT_ID"`,
        troubleshooting: [
            { title: 'Inspector not scanning ECR images', solution: 'Ensure Amazon Inspector is enabled for ECR scanning in the Inspector console. Images must be pushed after Inspector is enabled to trigger a scan. Enable ECR Enhanced Scanning under ECR → Settings → Scanning.' },
            { title: 'SBOM export fails with access denied', solution: 'The IAM role needs inspector2:CreateSbomExport permission and S3 write access to the destination bucket. The Inspector service role also needs to be able to write to the S3 bucket.' },
        ],
    },


    {
        name: 'Checkmarx CxSCA',
        slug: 'checkmarx-sca',
        iconSlug: 'checkmarx',
        type: 'saas',
        formats: ['SARIF', 'CycloneDX', 'SPDX', 'JSON'],
        tagline: 'SCA from Checkmarx One platform with reachability analysis and contextual risk',
        description: 'Integrate Checkmarx SCA with Vulnesis. Use the Checkmarx One CLI (cx) to scan dependencies and export results as SARIF or CycloneDX for upload to Vulnesis.',
        keywords: 'Checkmarx, CxSCA, SCA, SARIF, CycloneDX, dependency scanning, Vulnesis',
        docsUrl: 'https://docs.checkmarx.com/',
        overview: "Checkmarx SCA (part of the Checkmarx One unified platform) provides software composition analysis with contextual risk scoring. It scans your project\'s open-source dependencies for vulnerabilities, licence issues, and supply chain risks. The Checkmarx One CLI (<code>cx</code>) runs locally and exports findings in SARIF, CycloneDX, and other formats.",
        whatItDoes: 'Checkmarx SCA analyses dependency manifests and lockfiles, correlates packages against its vulnerability database, and applies contextual risk scoring based on reachability analysis for Java and .NET projects. SARIF export enables GitHub Code Scanning integration. CycloneDX SBOM export provides a portable inventory.',
        prerequisites: [
            'Checkmarx One account (enterprise)',
            'cx CLI installed (download from Checkmarx portal)',
            'CX_CLIENT_ID, CX_CLIENT_SECRET, and CX_BASE_URI environment variables',
        ],
        saasExportSteps: [
            'Download the cx CLI from the Checkmarx One portal.',
            'Authenticate: cx auth login --client-id $CX_CLIENT_ID --client-secret $CX_CLIENT_SECRET --base-uri $CX_BASE_URI',
            'Run SCA scan: cx scan create --scan-types sca --project-name myproject -s .',
            'View scan results: cx results show --scan-id $SCAN_ID --report-format sarif --output-name checkmarx-sca',
            'Upload to Vulnesis: vulnesis upload --file checkmarx-sca.sarif',
        ],
        saasExportCommand: `# Run scan and export SARIF
cx scan create \
  --scan-types sca \
  --project-name myproject \
  -s . && \
cx results show \
  --scan-id \${SCAN_ID} \
  --report-format sarif \
  --output-name checkmarx-sca

vulnesis upload --file checkmarx-sca.sarif`,
        ciSnippet: `- name: Checkmarx One SCA Scan
  uses: checkmarx-ts/checkmarx-one-github-action@v1
  with:
    base-uri: \${{ secrets.CX_BASE_URI }}
    client-id: \${{ secrets.CX_CLIENT_ID }}
    client-secret: \${{ secrets.CX_CLIENT_SECRET }}
    scan-types: 'sca'
    output-format: 'sarif'

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: checkmarx-sca
    path: results/cx_result.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Authentication failed', solution: 'Verify CX_CLIENT_ID, CX_CLIENT_SECRET, and CX_BASE_URI are correct. Client credentials are issued per organisation from the Checkmarx One portal under Settings → Access Management → Clients.' },
            { title: 'Scan type SCA not available', solution: 'SCA scanning requires a Checkmarx SCA licence. Verify your Checkmarx One subscription includes SCA. Some licences only cover SAST or DAST.' },
        ],
    },


    {
        name: 'OpenText Debricked',
        slug: 'opentext-debricked',
        iconSlug: 'opentext',
        type: 'saas',
        formats: ['CycloneDX', 'SPDX', 'SARIF', 'JSON'],
        tagline: 'SCA from OpenText with developer-first automation and policy enforcement',
        description: 'Integrate OpenText Debricked with Vulnesis. Use the Debricked CLI to scan dependencies and export CycloneDX SBOMs from the Debricked dashboard for upload to Vulnesis.',
        keywords: 'Debricked, OpenText, SCA, CycloneDX, SPDX, dependency analysis, Vulnesis',
        docsUrl: 'https://docs.debricked.com/',
        overview: 'Debricked (acquired by OpenText) is a developer-focused SCA platform that integrates into developer workflows via GitHub, GitLab, Jira, and CLI. It analyses dependencies for vulnerabilities, licence issues, and supply chain risks. The Debricked CLI scans project lockfiles and exports results in multiple formats.',
        whatItDoes: 'Debricked scans dependency lockfiles and manifests, correlates packages against its vulnerability database, and provides automated fix suggestions. SBOMs can be exported in CycloneDX and SPDX formats from the Debricked dashboard. The CLI supports CI/CD integration with configurable quality gates.',
        prerequisites: [
            'Debricked account at debricked.com',
            'API token from Debricked → Settings → API tokens',
            'Debricked CLI or curl for API access',
        ],
        saasExportSteps: [
            'Install the Debricked CLI: curl -sfL https://releases.debricked.com/debricked-cli/latest/debricked-linux-amd64 -o debricked && chmod +x debricked',
            'Authenticate: set DEBRICKED_TOKEN environment variable.',
            'Run scan: ./debricked scan -t $DEBRICKED_TOKEN -r myrepo -c mycommit .',
            'Navigate to app.debricked.com → your repository → Dependencies → Export SBOM.',
            'Download CycloneDX or SPDX SBOM and upload to Vulnesis.',
        ],
        saasExportCommand: `# Scan via Debricked CLI
./debricked scan \
  -t "\${DEBRICKED_TOKEN}" \
  -r "\${REPO_NAME}" \
  -c "\${COMMIT_ID}" \
  .

# Export SBOM via Debricked API
curl -s "https://app.debricked.com/api/1.0/open/sbom?repositoryId=\${REPO_ID}" \
  -H "Authorization: Bearer \${DEBRICKED_TOKEN}" \
  -H "Accept: application/vnd.cyclonedx+json" \
  -o debricked-sbom.cdx.json

vulnesis upload --file debricked-sbom.cdx.json`,
        ciSnippet: `- name: Debricked scan
  uses: debricked/actions@v1
  with:
    integration-id: github-actions
  env:
    DEBRICKED_TOKEN: \${{ secrets.DEBRICKED_TOKEN }}`,
        troubleshooting: [
            { title: 'Repository not found in Debricked', solution: 'The repository must exist in Debricked before scanning. Connect it via Settings → Repositories → Add repository in the Debricked dashboard, or it will be auto-created on first successful scan.' },
            { title: 'SBOM export returns empty components', solution: 'Ensure the scan completed successfully before exporting. The SBOM reflects the latest resolved scan for the repository. Wait for Debricked to process the upload (usually < 1 minute).' },
        ],
    },


    {
        name: 'Coinbase Salus',
        slug: 'coinbase-salus',
        iconSlug: 'coinbasesalus',
        type: 'cli',
        formats: ['JSON'],
        tagline: 'Security scanner coordinator from Coinbase: orchestrate multiple scanners in one Docker run',
        description: 'Integrate Coinbase Salus with Vulnesis. Run Salus to coordinate multiple security scanners (Brakeman, npm audit, Bundler Audit, and more) in a single Docker command and export JSON findings.',
        keywords: 'Salus, Coinbase, security scanner, multi-tool, Docker, JSON, Vulnesis',
        docsUrl: 'https://github.com/coinbase/salus',
        repoUrl: 'https://github.com/coinbase/salus',
        installMethod: 'docker',
        installCommand: `docker pull coinbase/salus`,
        installNotes: 'Salus runs as a Docker container that mounts your project directory and coordinates multiple security scanners. It supports Brakeman (Ruby), npm audit (Node.js), Bundler Audit (Ruby), Gosec (Go), PatternSearch, and others. Results are aggregated into a single JSON report. Note: Salus is no longer actively maintained by Coinbase but the Docker image remains functional.',
        scanCommand: `docker run --rm \
  -v $(pwd):/home/repo \
  coinbase/salus

# Output is written to salus_report.json in the mounted directory`,
        scanExplainer: 'Salus mounts the project at <code>/home/repo</code>, auto-detects the project type, runs all relevant scanners, and writes a JSON report. Configure which scanners to enable in <code>salus.yaml</code> in your project root. Without a config file, Salus runs all auto-detected scanners.',
        scanLanguage: 'bash',
        overview: 'Salus (Security Scanner Coordinator) was created by Coinbase to coordinate multiple security scanners in a single Docker image. Instead of configuring multiple scanner tools individually, Salus detects your project type and runs all applicable scanners, making security scanning a simple one-line Docker command. It is particularly useful for polyglot repositories or teams who want consistent security scanning without maintaining individual scanner configurations.',
        whatItDoes: 'Salus automatically detects your project type and runs applicable scanners: Brakeman for Ruby/Rails, npm audit for Node.js, Bundler Audit for Ruby gems, GoSec for Go, PatternSearch for custom pattern matching. Results are aggregated into a single JSON report with findings from all scanners.',
        prerequisites: [
            'Docker installed and running',
            'Project mounted at /home/repo',
            'Optional: salus.yaml configuration file in project root',
        ],
        outputExplainer: "Salus outputs <code>salus_report.json</code> containing findings from all scanners that ran. The report includes a <code>passed</code> boolean, per-scanner results, and scanner errors. Each scanner section contains findings in the scanner\'s native format.",
        advancedCommands: [
            { title: 'Run with custom config', code: 'docker run --rm -v $(pwd):/home/repo -e SALUS_CONFIGURATION=file://salus.yaml coinbase/salus' },
            { title: 'Run specific scanners only', code: '# salus.yaml: enable only npm audit\nscanner:\n  - npm_audit' },
        ],
        ciSnippet: `- name: Run Salus security scan
  run: |
    docker run --rm \
      -v \${{ github.workspace }}:/home/repo \
      coinbase/salus

- name: Upload to Vulnesis
  run: vulnesis upload --file salus_report.json`,
        troubleshooting: [
            { title: 'No output file generated', solution: 'Salus writes salus_report.json to /home/repo inside the container (which is your project directory on the host). Ensure the Docker volume mount is correct: -v $(pwd):/home/repo.' },
            { title: 'Salus fails silently', solution: 'Add --env SALUS_LOG_LEVEL=debug to see what Salus is doing. Check that the Docker image version is current: docker pull coinbase/salus. Some scanners may fail if their dependencies are not in the image.' },
        ],
    },


    {
        name: 'NowSecure',
        slug: 'nowsecure',
        iconSlug: 'nowsecure',
        type: 'saas',
        formats: ['JSON', 'SARIF', 'PDF'],
        tagline: 'Automated mobile app security testing platform for iOS and Android with REST API findings export',
        description: 'Integrate NowSecure with Vulnesis. Use the NowSecure REST API to retrieve automated mobile security assessment findings and upload to Vulnesis for mobile vulnerability tracking.',
        keywords: 'NowSecure, mobile security, iOS, Android, MAST, REST API, findings, SARIF, Vulnesis',
        docsUrl: 'https://support.nowsecure.com/hc/en-us/articles/4422321652621-Assessments-REST-API',
        overview: 'NowSecure is a purpose-built mobile application security testing (MAST) platform that automates dynamic and static analysis of iOS and Android applications at scale. It connects to real or emulated devices to perform behavioural analysis: network traffic inspection, data storage examination, binary analysis, cryptographic weakness detection, and API security testing. Results are accessible via a REST API for integration with Vulnesis.',
        whatItDoes: 'NowSecure assessments detect OWASP Mobile Top 10 vulnerabilities including insecure data storage, weak cryptography, improper platform usage, insecure authentication, and sensitive data leakage. Findings are accessible via the REST API as JSON objects with severity, category, description, proof-of-concept, and remediation guidance. Results can also be exported as SARIF for GitHub Code Scanning integration.',
        prerequisites: [
            'NowSecure Platform account',
            'API token from NowSecure → Account → API Token',
            'Mobile app binary (APK/IPA) to scan',
        ],
        saasExportSteps: [
            'Log in to the NowSecure Platform → Account → API Token to generate your token.',
            'Submit a mobile app: POST https://api.nowsecure.com/build with the IPA/APK file.',
            'Poll status: GET https://api.nowsecure.com/app/{platform}/{package}/assessment/{taskId}/status',
            'Retrieve findings: GET https://api.nowsecure.com/assessment/{taskId}/results',
            'Export as JSON and upload to Vulnesis.',
        ],
        saasExportCommand: `NS_TOKEN="your-api-token"
TASK_ID="your-assessment-task-id"
PLATFORM="android"  # or ios

# Retrieve assessment findings
curl -s "https://api.nowsecure.com/assessment/\${TASK_ID}/results" \
  -H "Authorization: Bearer \${NS_TOKEN}" \
  -H 'Accept: application/json' | jq '.findings' > nowsecure-findings.json

# Upload to Vulnesis
vulnesis upload --file nowsecure-findings.json`,
        ciSnippet: `- name: Submit app to NowSecure
  env:
    NS_TOKEN: \${{ secrets.NS_TOKEN }}
  run: |
    TASK_ID=$(curl -s -X POST "https://api.nowsecure.com/build" \
      -H "Authorization: Bearer \$NS_TOKEN" \
      -F "binary=@app-release.apk" | jq -r '.task')
    echo "TASK_ID=\$TASK_ID" >> \$GITHUB_ENV

- name: Retrieve findings
  run: |
    sleep 300  # Allow time for assessment
    curl -s "https://api.nowsecure.com/assessment/\$TASK_ID/results" \
      -H "Authorization: Bearer \$NS_TOKEN" | jq '.findings' > nowsecure-findings.json

- name: Upload to Vulnesis
  run: vulnesis upload --file nowsecure-findings.json`,
        troubleshooting: [
            { title: 'Assessment status shows "failed" immediately', solution: 'NowSecure requires correctly signed app binaries. Ensure the app is debuggable or signed with a test certificate. For iOS, the device UDID must be registered with NowSecure.' },
            { title: 'Empty findings array after completion', solution: 'Verify the app launches normally. Some apps with certificate pinning or root detection terminate early, resulting in limited findings. Contact NowSecure support for bypass techniques.' },
        ],
    },


    {
        name: 'Parlay',
        slug: 'parlay',
        iconSlug: 'parlay',
        type: 'cli',
        formats: ['CycloneDX', 'SPDX'],
        tagline: 'SBOM enrichment tool by Snyk that adds vulnerability and package metadata to existing SBOMs',
        description: 'Enrich CycloneDX SBOMs with vulnerability data from Snyk and package metadata from ecosyste.ms using Parlay, then upload the enriched SBOM to Vulnesis.',
        keywords: 'Parlay, SBOM enrichment, Snyk, CycloneDX, vulnerabilities, licence, ecosyste.ms, Vulnesis',
        docsUrl: 'https://github.com/snyk/parlay',
        repoUrl: 'https://github.com/snyk/parlay',
        installMethod: 'go',
        installCommand: `go install github.com/snyk/parlay@latest

# or download binary from GitHub releases:
# https://github.com/snyk/parlay/releases/latest`,
        installNotes: 'Parlay installs as a single Go binary. Set the <code>SNYK_TOKEN</code> environment variable to enable Snyk vulnerability enrichment (requires a Snyk account). Parlay reads from stdin and writes to stdout, making it composable with other SBOM tools in Unix pipes.',
        scanCommand: `cat bom.json | parlay ecosystems enrich - | parlay snyk enrich - | jq '.' > enriched-bom.json`,
        scanExplainer: 'Parlay works as a pipeline: pipe a CycloneDX SBOM through <code>parlay ecosystems enrich -</code> to add package metadata from ecosyste.ms, then through <code>parlay snyk enrich -</code> to add Snyk vulnerability data. Each command reads from stdin and writes to stdout. The <code>-</code> argument tells Parlay to read from stdin.',
        scanLanguage: 'bash',
        overview: 'Parlay is an open-source SBOM enrichment tool developed by Snyk. It takes an existing CycloneDX or SPDX SBOM and adds additional metadata from third-party data sources: vulnerability data from the Snyk vulnerability database and package health metrics from ecosyste.ms. Parlay operates as a Unix filter, making it easy to insert into any SBOM pipeline.',
        whatItDoes: 'Parlay adds two categories of enrichment: ecosyste.ms data (source repository URL, package age, maintenance status, download counts) and Snyk vulnerability data (known CVEs for each component). The enriched SBOM contains the original component data plus additional properties and vulnerabilities sections populated from these external sources.',
        prerequisites: [
            'Go 1.21+ (for go install) or pre-built binary',
            'SNYK_TOKEN environment variable (for Snyk vulnerability enrichment)',
            'Existing CycloneDX SBOM to enrich',
        ],
        advancedCommands: [
            { title: 'Ecosystems enrichment only (no Snyk account needed)', code: 'cat bom.json | parlay ecosystems enrich - | jq . > enriched-bom.json' },
            { title: 'Generate SBOM with Syft, enrich with Parlay', code: 'syft -o cyclonedx-json . | parlay ecosystems enrich - | parlay snyk enrich - > enriched-bom.json' },
        ],
        ciSnippet: `- name: Install Parlay
  run: go install github.com/snyk/parlay@latest

- name: Enrich SBOM
  env:
    SNYK_TOKEN: \${{ secrets.SNYK_TOKEN }}
  run: cat bom.json | parlay ecosystems enrich - | parlay snyk enrich - > enriched-bom.json

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: parlay
    path: enriched-bom.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Snyk enrichment returns no vulnerabilities', solution: 'Ensure SNYK_TOKEN is set to a valid Snyk API token. Parlay uses the purl from each SBOM component to query Snyk; if purls are missing or malformed, Snyk lookups will silently fail.' },
            { title: 'parlay: command not found after go install', solution: 'Ensure $GOPATH/bin is in your PATH: export PATH="$PATH:$(go env GOPATH)/bin". Alternatively, download a pre-built binary from https://github.com/snyk/parlay/releases.' },
        ],
    },


    {
        name: 'Socket',
        slug: 'socket-security',
        iconSlug: 'socket',
        type: 'saas',
        formats: ['JSON', 'SARIF'],
        tagline: 'Supply chain security for npm, PyPI, and Go, detecting malicious packages in real time',
        description: 'Integrate Socket with Vulnesis. Use the Socket API to retrieve supply chain risk alerts for your npm, PyPI, and Go dependencies, then upload findings to Vulnesis.',
        keywords: 'Socket, supply chain security, npm, PyPI, Go, malicious packages, API, JSON, Vulnesis',
        docsUrl: 'https://docs.socket.dev/',
        overview: 'Socket is a supply chain security platform that analyses open-source packages for malicious behaviour, suspicious code patterns, and risky capabilities, not just known CVEs. It monitors npm, PyPI, Go, Maven, NuGet, and other ecosystems in real time, detecting packages that perform unexpected network requests, access the filesystem, execute shell commands, or steal environment variables during installation.',
        whatItDoes: 'Socket performs static analysis on every version of every published package. It checks for 70+ risk signals: install scripts with network calls, obfuscated code, typosquats, dependency confusion attacks, backdoors, and cryptomining. Results are surfaced via GitHub/GitLab PR comments, the Socket CLI, and a REST API. Supply chain risk alerts can be exported as JSON for Vulnesis ingestion.',
        prerequisites: [
            'Socket account at socket.dev',
            'API key from Socket Settings → API Keys',
            'socket-security GitHub App installed (for automated PR comments)',
        ],
        saasExportSteps: [
            'Sign up at socket.dev and connect your GitHub organisation.',
            'Generate an API key from Settings → API → Create API Key.',
            'Query package risk: GET https://api.socket.dev/v0/npm/{packageName}/{version}/issues',
            'For organisation findings: GET https://api.socket.dev/v0/orgs/{orgSlug}/report',
            'Export JSON and upload to Vulnesis.',
        ],
        saasExportCommand: `SOCKET_TOKEN="your-api-key"

# Get issues for a specific package
curl -s "https://api.socket.dev/v0/npm/lodash/4.17.21/issues" \
  -H "Authorization: Bearer \${SOCKET_TOKEN}" | jq '.issues' > socket-issues.json

# Organisation-wide supply chain report
curl -s "https://api.socket.dev/v0/orgs/your-org/report" \
  -H "Authorization: Bearer \${SOCKET_TOKEN}" | jq '.' > socket-org-report.json

# Upload to Vulnesis
vulnesis upload --file socket-org-report.json`,
        ciSnippet: `- name: Socket Supply Chain Check
  uses: nicktindall/socket-action@v1
  with:
    socket_security_api_key: \${{ secrets.SOCKET_SECURITY_API_KEY }}

- name: Export Socket findings
  env:
    SOCKET_TOKEN: \${{ secrets.SOCKET_SECURITY_API_KEY }}
    SOCKET_ORG: \${{ secrets.SOCKET_ORG }}
  run: |
    curl -s "https://api.socket.dev/v0/orgs/\$SOCKET_ORG/report" \
      -H "Authorization: Bearer \$SOCKET_TOKEN" | jq '.' > socket-report.json

- name: Upload to Vulnesis
  run: vulnesis upload --file socket-report.json`,
        troubleshooting: [
            { title: '403 Forbidden on org report endpoint', solution: 'The organisation report endpoint requires an API key with org-level permissions. Verify your plan includes org-wide reporting. Standard package-level keys are sufficient for per-package queries only.' },
            { title: 'Missing packages in Socket analysis', solution: 'Socket analyses packages published to public registries. Private packages are not analysed by default. Use the Socket CLI (socket scan) which can analyse local lock files including private package references.' },
        ],
    },


    {
        name: 'Phylum',
        slug: 'phylum',
        iconSlug: 'phylum',
        type: 'saas',
        formats: ['JSON'],
        tagline: 'Package origin and malware detection platform protecting against supply chain attacks',
        description: 'Integrate Phylum with Vulnesis. Use the Phylum CLI and REST API to analyse dependencies for malware, suspicious behaviour, and supply chain risks, then export findings to Vulnesis.',
        keywords: 'Phylum, supply chain security, malware, package analysis, npm, PyPI, JSON, Vulnesis',
        docsUrl: 'https://docs.phylum.io/',
        overview: 'Phylum is a software supply chain security platform that analyses open-source packages for malicious code, suspicious capabilities, author risk, engineering risk, and licence risk. It uses static analysis to detect packages with unexpected install scripts, obfuscated payloads, typosquats, and supply chain attack vectors across npm, PyPI, Maven, NuGet, Go, Ruby, and CocoaPods.',
        whatItDoes: 'Phylum assigns risk scores (0-10) to packages across five dimensions: malicious code, vulnerability, engineering quality, author reputation, and licence compliance. The CLI analyzes lockfiles and compares packages against the Phylum threat intelligence database. Results are available as JSON with per-package risk breakdowns and threat indicators.',
        prerequisites: [
            'Phylum CLI: curl https://sh.phylum.io | sh',
            'Phylum account at app.phylum.io',
            'PHYLUM_API_KEY or phylum auth login',
        ],
        saasExportSteps: [
            'Install the Phylum CLI: curl https://sh.phylum.io | sh',
            'Authenticate: phylum auth login or set PHYLUM_API_KEY',
            'Analyse your lockfile: phylum analyze package-lock.json --format json > phylum-analysis.json',
            'Upload to Vulnesis: vulnesis upload --file phylum-analysis.json',
        ],
        saasExportCommand: `# Install Phylum CLI
curl https://sh.phylum.io | sh

# Authenticate
phylum auth login

# Analyse project lockfile
phylum analyze package-lock.json --format json > phylum-analysis.json

# Upload to Vulnesis
vulnesis upload --file phylum-analysis.json`,
        ciSnippet: `- name: Phylum analysis
  uses: phylum-dev/phylum-analyze-pr-action@main
  with:
    phylum_token: \${{ secrets.PHYLUM_TOKEN }}
    lockfiles: 'package-lock.json'

- name: Export findings
  run: phylum analyze package-lock.json --format json > phylum-analysis.json

- name: Upload to Vulnesis
  run: vulnesis upload --file phylum-analysis.json`,
        troubleshooting: [
            { title: 'phylum analyze returns "project not found"', solution: 'Initialise a Phylum project: phylum init my-project && phylum link my-project. In CI, set PHYLUM_PROJECT_NAME to auto-create the project.' },
            { title: 'Threat feed API returns 403', solution: 'The Phylum threat feed requires a paid subscription. For free-tier analysis, use the phylum analyze CLI command which analyses your specific lockfile dependencies.' },
        ],
    },


    {
        name: 'Renovate',
        slug: 'renovate',
        iconSlug: 'renovate',
        type: 'cli',
        formats: ['JSON'],
        tagline: 'Automated dependency update bot for 90+ package managers with security-focused update prioritisation',
        description: 'Integrate Renovate with Vulnesis. Configure Renovate to create security update PRs on your repositories, enabling continuous patching of vulnerabilities detected by Vulnesis.',
        keywords: 'Renovate, automated dependency updates, security patches, npm, Maven, Docker, Vulnesis',
        docsUrl: 'https://docs.renovatebot.com/',
        repoUrl: 'https://github.com/renovatebot/renovate',
        installMethod: 'npx',
        installCommand: `# Run locally or in CI without global install
npx renovate --help

# Or use the Mend Renovate GitHub App (zero-config)
# Install at: https://github.com/apps/renovate`,
        installNotes: 'Renovate is most commonly used as the Mend Renovate GitHub App (zero configuration, install and go). For self-hosted use in CI, invoke via <code>npx renovate</code>. Requires Node.js 20+ and a GitHub/GitLab/Azure DevOps personal access token. Configure Renovate via a <code>renovate.json</code> file in your repository root.',
        scanCommand: `npx renovate --token $GITHUB_TOKEN --dry-run your-org/your-repo`,
        scanExplainer: '<code>--dry-run</code> shows what updates Renovate would create without actually opening PRs. Remove it to create actual PRs. Renovate discovers all package managers in the repository and creates targeted update PRs for each outdated dependency. Security updates are prioritised when vulnerabilities are detected.',
        scanLanguage: 'bash',
        overview: 'Renovate is the most feature-rich open-source automated dependency update tool, supporting 90+ package managers. It creates pull requests when newer versions of dependencies are available, grouping related updates, respecting semantic versioning, and integrating with vulnerability feeds to prioritise security updates. Renovate works with Vulnesis: Vulnesis identifies vulnerable components and Renovate provides the automated update mechanism to remediate them.',
        whatItDoes: 'Renovate scans repositories for dependency manifests, checks each dependency against upstream registries, and opens PRs for available updates. Security updates are prioritised: when a dependency has a known CVE, Renovate creates an immediate PR labelled "security". Renovate supports npm, Maven, Gradle, pip, Cargo, Go modules, Docker, Helm, and 85 more package managers.',
        prerequisites: [
            'Node.js 20+',
            'GitHub/GitLab/Bitbucket personal access token with repository write access',
            'renovate.json configuration file in target repositories (or use preset extends)',
        ],
        sections: [
            {
                heading: 'Configuring renovate.json for security-first updates',
                body: 'Configure Renovate to create immediate PRs for vulnerability patches and group related updates to reduce PR noise.',
                code: `{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": ["config:recommended"],
  "vulnerabilityAlerts": {
    "enabled": true,
    "labels": ["security"],
    "prPriority": 5
  },
  "packageRules": [
    {
      "matchUpdateTypes": ["patch"],
      "automerge": true
    }
  ]
}`,
                codeLanguage: 'json',
                codeFilename: 'renovate.json',
            },
        ],
        advancedCommands: [
            { title: 'Dry-run to preview planned PRs', code: 'npx renovate --dry-run --token $GITHUB_TOKEN your-org/your-repo' },
            { title: 'Validate renovate.json', code: 'npx renovate --print-config --config-file renovate.json' },
        ],
        ciSnippet: `name: Renovate
on:
  schedule:
    - cron: '0 3 * * *'
  workflow_dispatch:
jobs:
  renovate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - name: Run Renovate
        uses: renovatebot/github-action@v40
        with:
          token: \${{ secrets.RENOVATE_TOKEN }}`,
        troubleshooting: [
            { title: 'Too many PRs at once', solution: 'Configure prConcurrentLimit (max open PRs) and prHourlyLimit (max PRs per hour) in renovate.json. Use groupName to bundle related updates and automerge for low-risk patch updates.' },
            { title: 'Security updates not detected', solution: 'Add vulnerabilityAlerts: { enabled: true } to renovate.json. For GitHub-hosted repos, the Renovate app needs security_events read access to the GitHub Advisory Database.' },
        ],
    },


    {
        name: 'Retire.js',
        slug: 'retirejs',
        iconSlug: 'javascript',
        type: 'cli',
        formats: ['JSON', 'CycloneDX'],
        tagline: 'JavaScript vulnerability scanner detecting use of libraries with known CVEs',
        description: 'Integrate Retire.js with Vulnesis. Scan JavaScript projects for vulnerable library versions and export findings as JSON or CycloneDX for upload to Vulnesis.',
        keywords: 'Retire.js, JavaScript, vulnerable libraries, CVE, npm, CDN, JSON, CycloneDX, Vulnesis',
        docsUrl: 'https://retirejs.github.io/',
        repoUrl: 'https://github.com/retirejs/retire.js',
        installMethod: 'npx',
        installCommand: `npm install -g retire
# or use without install:
npx retire --help`,
        installNotes: 'Retire.js is available as an npm package. Use <code>npx retire</code> for zero-install CI use. Retire.js can scan installed node_modules and package.json, HTML files (for inline scripts and CDN URLs), and JavaScript files directly. The vulnerability database is fetched automatically from <code>jsrepository.json</code>.',
        scanCommand: `retire --outputformat json --outputpath retire-report.json --path .`,
        scanExplainer: '<code>--path .</code> scans the current directory recursively. <code>--outputformat json</code> produces structured JSON. <code>--outputpath</code> writes to a file. For CycloneDX SBOM output, use <code>--outputformat cyclonedxJSON</code> instead.',
        scanLanguage: 'bash',
        overview: 'Retire.js was one of the first tools dedicated to detecting the use of JavaScript libraries with known vulnerabilities. It maintains a curated database of vulnerable JavaScript library versions covering popular libraries like jQuery, Bootstrap, Angular, and hundreds of npm packages. Retire.js can detect vulnerabilities in bower dependencies, CDN-hosted scripts (by scanning HTML files), and npm-installed packages.',
        whatItDoes: 'Retire.js checks JavaScript files, HTML files (for inline scripts and CDN URLs), and node_modules against its vulnerability database. For each match, it reports the library name, detected version, vulnerable version range, CVE IDs, severity, and minimum safe version. The tool also supports CycloneDX SBOM output for supply-chain inventory.',
        prerequisites: [
            'Node.js 18+',
            'npm or npx',
            'node_modules installed for Node.js project scanning',
        ],
        outputExplainer: 'The JSON report contains an array of findings with file path, component name and version, CVE identifiers, severity, and fix recommendation. For CycloneDX output (<code>--outputformat cyclonedxJSON</code>), the file contains an SBOM of detected components with purl and hash data. Upload either to Vulnesis.',
        advancedCommands: [
            { title: 'Generate CycloneDX SBOM', code: 'retire --outputformat cyclonedxJSON --outputpath retire-sbom.cdx.json --path .' },
            { title: 'Set minimum severity', code: 'retire --outputformat json --outputpath retire-report.json --severity high --path .' },
            { title: 'Scan specific directory', code: 'retire --outputformat json --outputpath retire-report.json --path ./src' },
        ],
        ciSnippet: `- name: Install Retire.js
  run: npm install -g retire

- name: Run Retire.js scan
  run: retire --outputformat json --outputpath retire-report.json --path .

- name: Upload to Vulnesis
  run: vulnesis upload --file retire-report.json`,
        troubleshooting: [
            { title: 'retire: command not found', solution: 'Install globally: npm install -g retire. Or use npx retire. For npx cache issues: npx --yes retire@latest --version.' },
            { title: 'False positives on bundled files', solution: 'Retire.js scans file content for version strings. Bundled webpack outputs may contain multiple library versions. Use --ignore to skip dist/ and build/ directories.' },
        ],
    },


    {
        name: 'Dependency-Track',
        slug: 'dependency-track',
        iconSlug: 'dependencytrack',
        type: 'saas',
        formats: ['CycloneDX', 'SPDX', 'JSON', 'CSV'],
        tagline: 'OWASP SBOM analysis platform that continuously monitors components for known vulnerabilities',
        description: 'Integrate OWASP Dependency-Track with Vulnesis. Upload CycloneDX SBOMs, retrieve vulnerability findings via the REST API, and forward to Vulnesis for unified risk management.',
        keywords: 'Dependency-Track, OWASP, SBOM, CycloneDX, SCA, vulnerability management, REST API, Vulnesis',
        docsUrl: 'https://docs.dependencytrack.org/',
        repoUrl: 'https://github.com/DependencyTrack/dependency-track',
        installMethod: 'docker',
        installCommand: `# Deploy via Docker (bundled API server + frontend)
docker run -d -p 8080:8080 \
  --name dependency-track \
  -v "dependency-track:/data" \
  dependencytrack/bundled`,
        installNotes: "Dependency-Track\'s bundled Docker image includes both the API server and the frontend in a single container. For production, use the separate API server and frontend images for horizontal scaling. Default credentials: admin/admin. Change immediately after first login. The API is at <code>/api/v1/</code>.",
        scanCommand: `# Upload a CycloneDX SBOM via API
DT_URL="http://localhost:8080"
DT_APIKEY="your-api-key"
PROJECT_UUID="your-project-uuid"

curl -s -X PUT "$DT_URL/api/v1/bom" \
  -H "X-Api-Key: $DT_APIKEY" \
  -F "project=$PROJECT_UUID" \
  -F "bom=@bom.json"`,
        scanExplainer: 'Dependency-Track processes SBOMs asynchronously. After uploading, wait 30-60 seconds for analysis to complete, then retrieve findings via <code>GET /api/v1/finding/project/{uuid}</code>. The platform continuously re-analyses SBOMs as its vulnerability databases are updated, surfacing new findings automatically.',
        scanLanguage: 'bash',
        overview: 'OWASP Dependency-Track is an API-first SBOM analysis platform that allows organisations to identify and reduce risk in the software supply chain. It consumes CycloneDX SBOMs and continuously monitors every component against multiple vulnerability intelligence sources: NVD, GitHub Advisories, Sonatype OSS Index, Snyk, OSV, VulnDB, and EPSS. The platform tracks components across projects and alerts on new CVE disclosures.',
        whatItDoes: 'Dependency-Track analyses uploaded CycloneDX/SPDX SBOMs and maintains a per-project component inventory. When new CVEs are published that affect your components, Dependency-Track generates findings automatically without requiring re-upload. The REST API provides access to findings, metrics, risk scores, and policy violations. Export findings as JSON for Vulnesis ingestion.',
        prerequisites: [
            'Docker (or Java 11+ for bare-metal)',
            'Minimum 4 GB RAM for production use',
            'API key from Administration → Access Management → Teams → Automation',
        ],
        saasExportSteps: [
            'Deploy Dependency-Track: docker run -d -p 8080:8080 dependencytrack/bundled',
            'Log in at http://localhost:8080 (admin/admin) and change the default password.',
            'Create a project and note its UUID.',
            'Upload your CycloneDX SBOM: PUT /api/v1/bom with the project UUID.',
            'Wait 30-60 seconds for analysis, then retrieve findings: GET /api/v1/finding/project/{uuid}',
            'Upload the JSON findings to Vulnesis.',
        ],
        outputExplainer: 'Dependency-Track finding JSON contains CVE IDs, CVSS scores, EPSS probability, affected component (name, version, purl), analysis status (FALSE_POSITIVE, NOT_AFFECTED, IN_TRIAGE, RESOLVED), and any analyst notes. The <code>suppressed=false</code> parameter excludes suppressed findings from the export.',
        advancedCommands: [
            { title: 'Retrieve findings via API', code: 'curl -s "http://localhost:8080/api/v1/finding/project/$PROJECT_UUID?suppressed=false" -H "X-Api-Key: $DT_APIKEY" | jq . > dt-findings.json' },
            { title: 'Export project SBOM', code: 'curl -s "http://localhost:8080/api/v1/bom/cyclonedx/project/$PROJECT_UUID" -H "X-Api-Key: $DT_APIKEY" -o project-bom.cdx.xml' },
        ],
        ciSnippet: `- name: Upload SBOM to Dependency-Track
  env:
    DT_URL: \${{ secrets.DT_URL }}
    DT_APIKEY: \${{ secrets.DT_APIKEY }}
    DT_PROJECT: \${{ secrets.DT_PROJECT_UUID }}
  run: |
    curl -s -X PUT "\$DT_URL/api/v1/bom" \
      -H "X-Api-Key: \$DT_APIKEY" \
      -F "project=\$DT_PROJECT" \
      -F "bom=@bom.json"
    sleep 60

- name: Export findings from Dependency-Track
  run: |
    curl -s "\$DT_URL/api/v1/finding/project/\$DT_PROJECT" \
      -H "X-Api-Key: \$DT_APIKEY" | jq '.' > dt-findings.json

- name: Upload to Vulnesis
  run: vulnesis upload --file dt-findings.json`,
        troubleshooting: [
            { title: 'SBOM upload accepted but no findings after processing', solution: 'Wait at least 60 seconds after upload. Poll GET /api/v1/project/{uuid}/metrics to check when lastBomImport updates. Malformed CycloneDX files are silently discarded; validate your SBOM with cyclonedx-cli first.' },
            { title: '403 Forbidden on API calls', solution: 'Verify the API key has the correct permissions. Go to Administration → Access Management → Teams → your team, and ensure BOM_UPLOAD, VIEW_PORTFOLIO, and VULNERABILITY_ANALYSIS permissions are granted. API keys are team-scoped, not user-scoped.' },
        ],
    },


    {
        name: 'Arnica',
        slug: 'arnica',
        iconSlug: 'arnica',
        type: 'saas',
        formats: ['JSON', 'SARIF'],
        tagline: 'Pipelineless developer-centric AppSec platform covering SAST, SCA, secrets, and IaC',
        description: 'Integrate Arnica with Vulnesis. Use the Arnica API to export SAST and SCA findings from your repositories, then upload to Vulnesis for consolidated vulnerability management.',
        keywords: 'Arnica, AppSec, SAST, SCA, secrets, IaC, pipelineless, developer security, Vulnesis',
        docsUrl: 'https://docs.arnica.io/',
        overview: 'Arnica is a pipelineless application security platform that integrates directly with GitHub, GitLab, and Azure DevOps to provide real-time SAST, SCA, secrets detection, and IaC scanning without modifying CI/CD pipelines. It detects vulnerabilities as developers push changes and automatically assigns findings to the developer who introduced them, tracking remediation over time.',
        whatItDoes: 'Arnica continuously scans all repositories in a connected organisation across SAST (code vulnerabilities), SCA (dependency vulnerabilities), secrets (hardcoded credentials), and IaC (Terraform, Helm, Kubernetes misconfigurations). Findings are accessible via the Arnica API and can be exported as JSON. The platform uses risk-based prioritisation combining severity, reachability, exploitability, and business context.',
        prerequisites: [
            'Arnica account with GitHub, GitLab, or Azure DevOps connected',
            'API key from Arnica Settings → API Keys',
        ],
        saasExportSteps: [
            'Log in to Arnica → Settings → API Keys → Create API Key.',
            'Query findings: GET https://api.arnica.io/v1/findings with Authorization: Bearer <api-key>.',
            'Filter by type (SAST, SCA, secrets, IaC), severity, or repository.',
            'Convert JSON findings to Vulnetix-compatible format and upload.',
        ],
        saasExportCommand: `ARNICA_TOKEN="your-api-token"
ORG_ID="your-org-id"

# Export all high/critical findings
curl -s "https://api.arnica.io/v1/findings?orgId=\${ORG_ID}&severity=critical,high" \
  -H "Authorization: Bearer \${ARNICA_TOKEN}" | jq '.findings' > arnica-findings.json

# Upload to Vulnesis
vulnesis upload --file arnica-findings.json`,
        ciSnippet: `- name: Export Arnica findings
  env:
    ARNICA_TOKEN: \${{ secrets.ARNICA_TOKEN }}
    ARNICA_ORG: \${{ secrets.ARNICA_ORG_ID }}
  run: |
    curl -s "https://api.arnica.io/v1/findings?orgId=\$ARNICA_ORG&severity=critical,high" \
      -H "Authorization: Bearer \$ARNICA_TOKEN" | jq '.findings' > arnica-findings.json

- name: Upload to Vulnesis
  run: vulnesis upload --file arnica-findings.json`,
        troubleshooting: [
            { title: 'No findings returned for a repository', solution: 'Arnica requires the GitHub/GitLab/Azure DevOps app to be installed with repository access. Verify repositories are visible in the Arnica dashboard and the initial scan has completed (typically 5-15 minutes for first scan).' },
            { title: 'Missing SCA vulnerability details', solution: "Arnica\'s SCA findings include CVE IDs. Use the finding\'s cveId field to fetch enriched CVE data from NVD or Vulnesis\'s own vulnerability database for additional context." },
        ],
    },

    // ── DAST - Dynamic Application Security Testing ─────────────────────

    {
        name: 'OWASP ZAP',
        slug: 'owasp-zap',
        iconSlug: 'owasp',
        type: 'cli',
        formats: ['SARIF'],
        tagline: 'OWASP dynamic application security scanner',
        description: 'Integrate OWASP ZAP with Vulnesis. Run automated baseline, full, or API scans against web applications using Docker.',
        keywords: 'OWASP ZAP, DAST, dynamic analysis, SARIF, web security, Vulnesis',
        docsUrl: 'https://www.zaproxy.org/docs/',
        repoUrl: 'https://github.com/zaproxy/zaproxy',
        installMethod: 'docker',
        installCommand: 'docker pull ghcr.io/zaproxy/zaproxy:stable',
        scanCommand: 'docker run --rm -v $(pwd):/zap/wrk/:rw ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t https://target.com -J zap-report.json',
        scanLanguage: 'bash',
        overview: 'OWASP ZAP is the world\'s most widely-used open-source DAST tool. It scans running web applications by crawling pages and sending attack payloads. Runs as Docker with pre-built scripts: <code>zap-baseline.py</code> (passive), <code>zap-full-scan.py</code> (active), <code>zap-api-scan.py</code> (APIs).',
        whatItDoes: 'ZAP crawls the target application, discovers endpoints, and tests each parameter for XSS, SQL injection, CSRF, and insecure headers. The baseline scan is passive and safe for production. The full scan sends active payloads; run only against test environments.',
        advancedCommands: [
            { title: 'Baseline scan with HTML report', code: 'docker run --rm -v $(pwd):/zap/wrk/:rw ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t https://target.com -r zap-report.html' },
            { title: 'Full scan (active + passive)', code: 'docker run --rm -v $(pwd):/zap/wrk/:rw ghcr.io/zaproxy/zaproxy:stable zap-full-scan.py -t https://target.com -J zap-full.json' },
            { title: 'API scan', code: 'docker run --rm -v $(pwd):/zap/wrk/:rw ghcr.io/zaproxy/zaproxy:stable zap-api-scan.py -t https://target.com/openapi.json -f openapi -J zap-api.json' },
            { title: 'With config file', code: 'docker run --rm -v $(pwd):/zap/wrk/:rw ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t https://target.com -g gen.conf -J zap-report.json' },
        ],
        ciSnippet: `- name: Run OWASP ZAP Baseline Scan
  run: |
    docker run --rm -v \${{ github.workspace }}:/zap/wrk/:rw \\
      ghcr.io/zaproxy/zaproxy:stable \\
      zap-baseline.py -t https://\${{ env.TARGET_URL }} -J zap-report.json
- name: Upload to Vulnesis
  run: vulnesis upload --file zap-report.json`,
        troubleshooting: [
            { title: 'Report formats', solution: 'ZAP supports -r (HTML), -w (Markdown), -x (XML), -J (JSON). JSON is recommended for Vulnesis upload.' },
            { title: 'Target not accessible', solution: 'ZAP needs network access to the target from inside the Docker container. Use --network=host for local targets.' },
            { title: 'Scan takes too long', solution: 'The baseline scan runs for 1 minute by default. Use -m <minutes> to adjust. Full scans can take much longer.' },
        ],
    },

    {
        name: 'Nuclei',
        slug: 'nuclei',
        iconSlug: 'nuclei',
        type: 'cli',
        formats: ['SARIF'],
        tagline: 'Fast vulnerability scanner using community templates',
        description: 'Integrate Nuclei with Vulnesis. Scan web applications and infrastructure using thousands of community-maintained templates with SARIF export.',
        keywords: 'Nuclei, DAST, vulnerability scanner, SARIF, templates, Vulnesis',
        docsUrl: 'https://docs.projectdiscovery.io/',
        repoUrl: 'https://github.com/projectdiscovery/nuclei',
        installMethod: 'go',
        installCommand: 'go install github.com/projectdiscovery/nuclei/v3/cmd/nuclei@latest',
        scanCommand: 'nuclei -u https://example.com -se nuclei.sarif',
        scanLanguage: 'bash',
        overview: 'Nuclei is ProjectDiscovery\'s template-based vulnerability scanner. Unlike traditional DAST tools that blindly crawl and fuzz, Nuclei uses <strong>YAML templates</strong> that describe exact vulnerability detection logic: each template targets a specific CVE, misconfiguration, or exposure. The community maintains <strong>9000+ templates</strong> covering CVEs, default credentials, exposed panels, misconfigurations, and more.',
        whatItDoes: 'Nuclei sends HTTP requests defined in templates and checks responses against matchers (status codes, headers, body content, regex). Templates can chain multiple requests, extract values, and use conditional logic. This makes it precise: each template is a focused test for one vulnerability with low false-positive rates. Templates are categorized by severity (critical, high, medium, low, info) and tagged by type (cve, exposure, misconfiguration, etc.).',
        prerequisites: [
            'Go toolchain (for go install), or download binary from GitHub releases',
            'Network access to target',
        ],
        installNotes: '<code>go install</code> works cleanly. Templates are downloaded automatically on first run. Use <code>nuclei -update-templates</code> to fetch the latest.',
        scanExplainer: '<code>-u</code> sets the target URL. <code>-se</code> (sarif-export) writes SARIF output to a file. Unlike most SAST tools, Nuclei is a <strong>DAST tool</strong>: it sends real HTTP requests to a running target. Do not scan targets you don\'t own or have permission to test.',
        outputExplainer: 'Each SARIF result includes the template ID, matched CVE (if applicable), severity, the URL that triggered the finding, and the matched evidence (response snippet). Template IDs follow the pattern <code>category/subcategory/name</code> (e.g., <code>cves/2024/CVE-2024-1234</code>).',
        sections: [
            {
                heading: 'Template selection',
                body: 'Nuclei\'s template library is organised into directories by category. Use <code>-t</code> to target specific directories, <code>-tags</code> to filter by tag, and <code>-severity</code> to filter by severity level. This lets you run focused scans, for example only critical CVEs, or only misconfiguration checks.<ul><li><code>-t cves/</code>: All CVE templates</li><li><code>-t exposures/</code>: Exposed panels, configs, backups</li><li><code>-t misconfiguration/</code>: Server and application misconfigurations</li><li><code>-tags token</code>: Templates tagged with "token"</li><li><code>-severity critical,high</code>: Only critical and high severity templates</li></ul>',
                code: `# Scan only for critical CVEs
nuclei -u https://example.com -t cves/ -severity critical -se nuclei.sarif

# Scan for exposed panels and misconfigurations
nuclei -u https://example.com -t exposures/ -t misconfiguration/ -se nuclei.sarif

# Scan with specific tags
nuclei -u https://example.com -tags cve,oast -se nuclei.sarif`,
                codeLanguage: 'bash',
            },
            {
                heading: 'Scanning multiple targets',
                body: 'Use <code>-l</code> with a file containing one URL per line to scan multiple targets in a single run. This is useful for scanning all subdomains discovered during reconnaissance, or a list of internal services. Nuclei handles concurrency automatically; use <code>-c</code> to control the number of concurrent templates and <code>-rl</code> to set a global rate limit.',
                code: `# Create a target list
echo "https://app.example.com" > targets.txt
echo "https://api.example.com" >> targets.txt
echo "https://admin.example.com" >> targets.txt

# Scan all targets
nuclei -l targets.txt -severity critical,high -se nuclei.sarif

# With rate limiting (50 req/sec) and concurrency (10 templates)
nuclei -l targets.txt -rl 50 -c 10 -se nuclei.sarif`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Scan with severity filter', code: 'nuclei -u https://example.com -severity critical,high -se nuclei.sarif' },
            { title: 'Scan multiple targets from file', code: 'nuclei -l targets.txt -se nuclei.sarif' },
            { title: 'Use specific templates', code: 'nuclei -u https://example.com -t cves/ -t exposures/ -se nuclei.sarif' },
            { title: 'Rate limit and timeout', code: 'nuclei -u https://example.com -rl 50 -timeout 15 -c 10 -se nuclei.sarif' },
            { title: 'Update templates', code: 'nuclei -update-templates' },
        ],
        ciSnippet: `- name: Install Nuclei
  run: go install github.com/projectdiscovery/nuclei/v3/cmd/nuclei@latest
- name: Run Nuclei
  run: nuclei -u https://\${{ env.TARGET_URL }} -severity critical,high -se nuclei.sarif
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: nuclei
    path: nuclei.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'No templates found', solution: 'Run nuclei -update-templates to download the latest community templates.' },
            { title: 'Target not responding', solution: 'Nuclei is a DAST tool; it needs a running target. Check the URL is accessible.' },
            { title: 'Rate limited by target', solution: 'Reduce the rate limit with -rl 10 and concurrency with -c 5.' },
        ],
    },


    {
        name: 'Burp Suite',
        slug: 'burp-suite',
        iconSlug: 'burpsuite',
        type: 'saas',
        formats: ['XML', 'HTML', 'JSON'],
        tagline: 'Industry-standard web security testing platform from PortSwigger',
        description: 'Integrate Burp Suite findings with Vulnesis. Export scan results from Burp Suite Professional or Enterprise Edition as XML or JSON, then upload to Vulnesis for centralised vulnerability management.',
        keywords: 'Burp Suite, PortSwigger, DAST, web security, proxy, scanner, Professional, Enterprise, Vulnesis',
        docsUrl: 'https://portswigger.net/burp/documentation',
        overview: 'Burp Suite is the de-facto standard platform for web application security testing. The Professional edition provides an intercepting proxy, scanner, and manual testing tools. The Enterprise edition adds headless, scheduled, and CI-integrated scanning at scale. Both editions can export findings for ingestion into vulnerability management platforms like Vulnesis.',
        whatItDoes: 'Burp Suite scans web applications for over 100 vulnerability classes including SQL injection, XSS, SSRF, XXE, insecure deserialisation, and authentication flaws. The scanner uses a browser-powered engine that renders JavaScript, handles SPA routing, and follows complex authentication flows. Enterprise Edition adds CI/CD integration, team collaboration, and central reporting.',
        saasExportSteps: [
            'Complete your scan in Burp Suite Professional or Enterprise Edition.',
            'In Burp Professional: go to Target → Site map → right-click target → Issues → Report issues for this host.',
            'In the reporting wizard, choose XML format for machine-readable output.',
            'In Burp Enterprise: navigate to Scans → select scan → Export report. Choose XML or JSON format.',
            'Upload the exported file to Vulnesis via Upload → Select file.',
        ],
        saasExportCommand: `# Fetch scan results from Burp Enterprise Edition REST API
curl -s -H "Authorization: Bearer \${BURP_API_KEY}" \
  "\${BURP_ENTERPRISE_URL}/api/v1/scans/\${SCAN_ID}/report" \
  -o burp-report.xml

# Upload to Vulnesis
vulnesis upload --file burp-report.xml`,
        sections: [
            {
                heading: 'Enterprise Edition CI/CD integration',
                body: 'Burp Suite Enterprise Edition provides a REST API for triggering scans and retrieving results programmatically.',
                code: `# Start a scan via Enterprise REST API
curl -s -X POST \
  -H "Authorization: Bearer \${BURP_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{"name":"CI Scan","urls":["\${TARGET_URL}"],"scan_configurations":[{"name":"Crawl and Audit - Balanced"}]}' \
  "\${BURP_ENTERPRISE_URL}/api/v1/scans"

# Poll for completion
curl -s -H "Authorization: Bearer \${BURP_API_KEY}" \
  "\${BURP_ENTERPRISE_URL}/api/v1/scans/\${SCAN_ID}"`,
                codeLanguage: 'bash',
            },
        ],
        ciSnippet: `- name: Trigger Burp Enterprise scan
  id: scan
  run: |
    SCAN=$(curl -s -X POST \
      -H "Authorization: Bearer \${{ secrets.BURP_API_KEY }}" \
      -H "Content-Type: application/json" \
      -d "{\"name\":\"CI Scan\",\"urls\":[\"\${{ secrets.TARGET_URL }}\"]}" \
      "\${{ secrets.BURP_ENTERPRISE_URL }}/api/v1/scans")
    echo "scan_id=$(echo $SCAN | jq -r '.id')" >> $GITHUB_OUTPUT

- name: Download report
  run: |
    curl -s -H "Authorization: Bearer \${{ secrets.BURP_API_KEY }}" \
      "\${{ secrets.BURP_ENTERPRISE_URL }}/api/v1/scans/\${{ steps.scan.outputs.scan_id }}/report" \
      -o burp-report.xml

- name: Upload to Vulnesis
  run: vulnesis upload --file burp-report.xml`,
        troubleshooting: [
            { title: 'Reports only available in HTML in Professional', solution: 'Burp Suite Professional exports HTML and XML natively. For JSON, use the Enterprise REST API or the MITRE SAF CLI to convert XML to other formats.' },
            { title: 'Enterprise API returns 401 Unauthorized', solution: 'Generate a new API key from the Enterprise UI under Administration → API. Ensure the key has read and write permissions on scans.' },
        ],
    },


    {
        name: 'Spectral',
        slug: 'spectral',
        iconSlug: 'spectral',
        type: 'cli',
        language: 'YAML / JSON / OpenAPI / AsyncAPI',
        formats: ['SARIF', 'JSON'],
        tagline: 'Open-source API linter for OpenAPI, AsyncAPI, and any JSON/YAML document',
        description: 'Integrate Spectral with Vulnesis. Lint OpenAPI and AsyncAPI specifications for security misconfigurations and best practice violations, then upload SARIF findings to Vulnesis.',
        keywords: 'Spectral, API linting, OpenAPI, AsyncAPI, YAML, JSON, SARIF, security, Vulnesis',
        docsUrl: 'https://docs.stoplight.io/docs/spectral',
        repoUrl: 'https://github.com/stoplightio/spectral',
        installMethod: 'npx',
        installCommand: `# Zero-install via npx
npx @stoplight/spectral-cli --version

# Or install globally
npm install -g @stoplight/spectral-cli`,
        installNotes: 'Spectral is a Node.js CLI. Use <code>npx @stoplight/spectral-cli</code> for zero-install CI use, or install globally. Spectral requires a ruleset configuration (spectral.yml) or uses built-in rulesets for OpenAPI 2.0, 3.0, and 3.1, and AsyncAPI 2.x.',
        scanCommand: `npx @stoplight/spectral-cli lint api.yaml \
  --ruleset spectral.yml \
  --format sarif \
  --output spectral.sarif`,
        scanExplainer: '<code>--format sarif</code> produces SARIF v2.1.0 output. <code>--ruleset</code> specifies a custom or built-in ruleset. Without <code>--ruleset</code>, Spectral auto-detects OpenAPI/AsyncAPI and applies the appropriate built-in ruleset.',
        scanLanguage: 'bash',
        overview: "Spectral is a JSON/YAML linter from Stoplight that validates API specifications against configurable rules. It\'s the industry standard for API design governance: teams use it to enforce API style guides, security best practices, and consistency across OpenAPI (Swagger) and AsyncAPI definitions. Spectral\'s built-in OpenAPI ruleset checks for missing auth schemes, missing description fields, invalid references, and more.",
        whatItDoes: 'Spectral validates API specifications against rulesets. For security scanning, it checks for: missing security requirements, weak authentication schemes, exposed internal information in descriptions, missing response types, and API design anti-patterns. Custom rulesets can enforce organisation-specific security standards. SARIF output integrates with GitHub Code Scanning.',
        prerequisites: [
            'Node.js 18+',
            'npm or npx',
            'API specification file (OpenAPI 2.0/3.0/3.1 or AsyncAPI 2.x)',
        ],
        advancedCommands: [
            { title: 'Use built-in OpenAPI ruleset', code: 'npx @stoplight/spectral-cli lint api.yaml --ruleset @stoplight/spectral-rulesets/assets/rulesets/oas.yaml --format sarif --output spectral.sarif' },
            { title: 'Fail CI on errors only', code: 'npx @stoplight/spectral-cli lint api.yaml --fail-severity error --format sarif --output spectral.sarif' },
        ],
        ciSnippet: `- name: Lint API specification with Spectral
  run: npx @stoplight/spectral-cli lint api.yaml --format sarif --output spectral.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: spectral
    path: spectral.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'No ruleset found', solution: 'Spectral requires a ruleset file. Create .spectral.yml in your project root extending a built-in ruleset, or pass --ruleset explicitly. Built-in rulesets: spectral:oas for OpenAPI, spectral:asyncapi for AsyncAPI.' },
            { title: 'Too many warnings on OpenAPI spec', solution: 'Use --fail-severity error to only report findings at error level. Add an ignore list in your .spectral.yml for known acceptable deviations.' },
        ],
    },


    {
        name: 'Invicti',
        slug: 'invicti',
        iconSlug: 'invicti',
        type: 'saas',
        formats: ['XML', 'JSON', 'PDF'],
        tagline: 'Enterprise DAST with Proof-Based Scanning to eliminate false positives',
        description: "Integrate Invicti with Vulnesis. Export confirmed vulnerability findings from Invicti\'s Proof-Based Scanner as JSON via the REST API, then upload to Vulnesis.",
        keywords: 'Invicti, DAST, Proof-Based Scanning, enterprise, web security, API, Vulnesis',
        docsUrl: 'https://docs.invicti.com/',
        overview: 'Invicti (formerly Netsparker) is an enterprise-grade DAST platform known for its Proof-Based Scanning technology. Instead of just flagging potential vulnerabilities, Invicti automatically verifies them by safely exploiting the issue; if Invicti reports it, it is real. This dramatically reduces the false-positive rate.',
        whatItDoes: 'Invicti scans web applications and APIs for all OWASP Top 10 categories plus hundreds of additional checks. Its proof-based engine confirms SQL injection by safely extracting database version strings, confirms XSS by triggering JavaScript execution, and confirms RCE by retrieving system information, all without destructive operations.',
        saasExportSteps: [
            'Log in to Invicti Enterprise or Standard and navigate to Scans.',
            'Select a completed scan and click the Report button.',
            'Choose a report type (Executive Summary, Detailed Technical, or Vulnerabilities List).',
            'Select XML or PDF format and download.',
            'For JSON, use the REST API with your API token (see command below).',
            'Upload the file to Vulnesis via Upload → Select file.',
        ],
        saasExportCommand: `# Export vulnerabilities via Invicti REST API
curl -s \
  -H "Authorization: Basic $(echo -n "\${INVICTI_USER_ID}:\${INVICTI_API_TOKEN}" | base64)" \
  "https://www.netsparkercloud.com/api/1.0/scans/\${SCAN_ID}/vulnerabilities" \
  -o invicti-findings.json

vulnesis upload --file invicti-findings.json`,
        troubleshooting: [
            { title: 'API returns 401 Unauthorized', solution: 'Invicti uses Basic auth with User ID and API Token (not username/password). Navigate to Invicti → Profile → API Settings to retrieve your User ID and generate an API token.' },
            { title: 'Scan shows as "Scanning" indefinitely', solution: 'Large applications or slow network targets can cause long scan times. Set a scan duration limit in the scan settings or use incremental scanning.' },
        ],
    },


    {
        name: 'Acunetix',
        slug: 'acunetix',
        iconSlug: 'acunetix',
        type: 'saas',
        formats: ['XML', 'JSON', 'HTML', 'PDF'],
        tagline: 'Automated web vulnerability scanner with proof-of-concept exploits from Invicti',
        description: 'Integrate Acunetix findings with Vulnesis. Export scan results via the Acunetix REST API or UI as XML or JSON, then upload to Vulnesis for centralised triage and remediation tracking.',
        keywords: 'Acunetix, DAST, web vulnerability scanner, Invicti, SQL injection, XSS, REST API, Vulnesis',
        docsUrl: 'https://www.acunetix.com/resources/acunetix-manual/',
        overview: 'Acunetix (now part of the Invicti family) is an automated web application security scanner that detects over 7,000 vulnerabilities including SQL injection, XSS, SSRF, and authentication bypasses. It features a full-featured REST API for automation and integration with Jira, Azure DevOps, GitHub, and CI/CD systems.',
        whatItDoes: 'Acunetix crawls web applications including JavaScript-heavy SPAs using a built-in Chromium-based browser, then attacks discovered entry points. It generates proof-of-concept evidence for critical findings, reducing false-positive triage time. The REST API allows programmatic scan management, result retrieval, and export.',
        prerequisites: [
            'Acunetix account (cloud or on-premises)',
            'API key from Acunetix Profile → API Key',
        ],
        saasExportSteps: [
            'Log in to Acunetix and navigate to Vulnerabilities or Scans.',
            'Select the scan and click Generate Report, choosing XML or PDF format.',
            'Download the generated report.',
            'Alternatively, use the REST API to export findings as JSON (see command below).',
            'Upload to Vulnesis via Upload → Select file.',
        ],
        saasExportCommand: `# Export vulnerabilities via Acunetix REST API
curl -s \
  -H "X-Auth: \${ACUNETIX_API_KEY}" \
  -H "Content-Type: application/json" \
  "\${ACUNETIX_URL}/api/v1/vulnerabilities?q=status:open" \
  -o acunetix-findings.json

vulnesis upload --file acunetix-findings.json`,
        sections: [
            {
                heading: 'REST API scan automation',
                body: 'Acunetix provides a full REST API at <code>/api/v1/</code>. Create targets, start scans, monitor progress, and export results all via API. Authentication uses the <code>X-Auth</code> header.',
                code: `# Create a target
curl -s -X POST \
  -H "X-Auth: \${ACUNETIX_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{"address":"\${TARGET_URL}","description":"CI scan","type":"default","criticality":10}' \
  "\${ACUNETIX_URL}/api/v1/targets"

# Start a scan
curl -s -X POST \
  -H "X-Auth: \${ACUNETIX_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{"profile_id":"11111111-1111-1111-1111-111111111111","target_id":"\${TARGET_ID}"}' \
  "\${ACUNETIX_URL}/api/v1/scans"`,
                codeLanguage: 'bash',
            },
        ],
        troubleshooting: [
            { title: 'API returns 404 for /api/v1/ endpoints', solution: 'Acunetix on-premises and cloud instances may have different base URLs. Check the Acunetix UI → Profile → API Key for the correct endpoint URL.' },
            { title: 'Scan stuck in queued state', solution: 'Acunetix limits concurrent scans by licence tier. Check the scan queue in the UI and cancel stale scans to free capacity.' },
        ],
    },


    {
        name: 'Nikto',
        slug: 'nikto',
        iconSlug: 'nikto',
        type: 'cli',
        language: 'Perl',
        formats: ['JSON', 'XML', 'HTML', 'CSV'],
        tagline: 'Comprehensive web server scanner checking 6,700+ dangerous files and known vulnerabilities',
        description: 'Integrate Nikto with Vulnesis. Scan web servers for dangerous files, outdated software, misconfigurations, and known CVEs. Export JSON or XML reports for ingestion into Vulnesis.',
        keywords: 'Nikto, web server scanner, Perl, DAST, CVE, misconfigurations, Vulnesis',
        docsUrl: 'https://github.com/sullo/nikto/wiki',
        repoUrl: 'https://github.com/sullo/nikto',
        installMethod: 'docker',
        installCommand: `# Docker (recommended)
docker pull ghcr.io/sullo/nikto:latest

# Debian/Ubuntu
sudo apt install nikto

# macOS
brew install nikto`,
        installNotes: 'Nikto is a Perl script. The Docker image from <code>ghcr.io/sullo/nikto</code> is the most reliable way to run a consistent version. Mount a host directory as <code>/tmp</code> inside the container to retrieve output files.',
        scanCommand: `# Docker - write JSON report to current directory
docker run --rm \
  -v "$(pwd):/tmp" \
  ghcr.io/sullo/nikto:latest \
  -h https://example.com \
  -o /tmp/nikto-report.json \
  -Format json \
  -nointeractive`,
        scanExplainer: 'Nikto checks the target host against a database of 6,700+ known dangerous files and CGIs, outdated server software signatures, and common misconfigurations. <code>-Format json</code> writes structured JSON. <code>-nointeractive</code> suppresses prompts, required for CI. JSON output includes the vulnerability name, URL, method, description, and OSVDB reference.',
        scanLanguage: 'bash',
        overview: 'Nikto is one of the oldest and most widely-used open-source web server scanners. Written in Perl, it tests web servers for thousands of potentially dangerous files and programs, outdated server versions, and version-specific problems. Unlike DAST tools that attack running applications, Nikto focuses on infrastructure-level checks: exposed admin panels, default files, server version disclosure, and security headers.',
        whatItDoes: 'Nikto checks for dangerous files (e.g., /phpinfo.php, /admin/), outdated server software, misconfigured HTTP headers (missing security headers, permissive CORS), default credentials, SSL/TLS issues, and known CVEs mapped via OSVDB. The <code>-Tuning</code> flag narrows checks to specific categories. Nikto is fast but deliberately noisy; it is not designed for stealth.',
        prerequisites: [
            'Docker (or Perl 5.x with libwhisker2)',
            'Network access to the target web server',
        ],
        outputExplainer: 'The JSON output contains an array of findings, each with: hostname, ip, port, banner, osvdbid, method, url, and description. Upload the JSON file to Vulnesis via the Upload button.',
        sections: [
            {
                heading: 'Tuning the scan',
                body: 'The <code>-Tuning</code> flag accepts a list of check categories to run. This speeds up targeted scans and reduces noise.',
                code: `# Scan only for SQL injection (9), XSS-adjacent (4), and command execution (8)
docker run --rm -v "$(pwd):/tmp" ghcr.io/sullo/nikto:latest \
  -h https://example.com -Tuning 948 -o /tmp/nikto.json -Format json

# Time-bounded CI scan (15 minutes max)
docker run --rm -v "$(pwd):/tmp" ghcr.io/sullo/nikto:latest \
  -h https://example.com -maxtime 15m -nointeractive -o /tmp/nikto.json -Format json`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Bare-metal Perl', code: `nikto.pl -h https://example.com -o nikto.json -Format json -nointeractive` },
            { title: 'Scan with SSL and custom port', code: `docker run --rm -v "$(pwd):/tmp" ghcr.io/sullo/nikto:latest -h https://example.com -port 8443 -ssl -o /tmp/nikto.json -Format json` },
        ],
        ciSnippet: `- name: Run Nikto scan
  run: |
    docker run --rm -v "\$(pwd):/tmp" \
      ghcr.io/sullo/nikto:latest \
      -h \${{ secrets.TARGET_URL }} \
      -maxtime 15m -nointeractive \
      -o /tmp/nikto-report.json -Format json

- name: Upload to Vulnesis
  run: vulnesis upload --file nikto-report.json`,
        troubleshooting: [
            { title: 'Permission denied writing output file in Docker', solution: 'Mount the host directory as /tmp: -v "$(pwd):/tmp" and set output path to /tmp/report.json.' },
            { title: 'SSL handshake errors', solution: 'Add -ssl for HTTPS targets. For self-signed certs, this is expected; Nikto does not verify certificates by default.' },
        ],
    },


    {
        name: 'Wapiti',
        slug: 'wapiti',
        iconSlug: 'wapiti',
        type: 'cli',
        language: 'Python',
        formats: ['JSON', 'XML', 'HTML'],
        tagline: 'Black-box Python web application vulnerability scanner with 30+ attack modules',
        description: 'Integrate Wapiti with Vulnesis. Crawl and attack web applications to find SQL injection, XSS, XXE, SSRF, open redirects, and 30+ other vulnerability classes, then upload JSON reports.',
        keywords: 'Wapiti, DAST, web vulnerability scanner, Python, SQL injection, XSS, SSRF, Vulnesis',
        docsUrl: 'https://wapiti-scanner.github.io/',
        repoUrl: 'https://github.com/wapiti-scanner/wapiti',
        installMethod: 'uv',
        installCommand: `# Recommended - ephemeral run, no global install
uv run --with wapiti3 wapiti --version

# Or install globally with pip
pip install wapiti3`,
        installNotes: 'Wapiti is distributed as <code>wapiti3</code> on PyPI. The package name is <code>wapiti3</code> but the binary is <code>wapiti</code>. Requires Python 3.10+. The <code>uv run --with wapiti3</code> approach spins up an isolated environment, ideal for CI.',
        scanCommand: `uv run --with wapiti3 wapiti \
  -u https://example.com/ \
  --scope folder \
  -f json \
  -o wapiti-report.json`,
        scanExplainer: 'Wapiti first crawls the target URL to discover forms, parameters, and endpoints, then replays each with attack payloads. <code>--scope folder</code> limits crawling to the base path and below. <code>-f json</code> writes structured JSON to the file specified by <code>-o</code>. Output contains each vulnerability with request/response details.',
        scanLanguage: 'bash',
        overview: 'Wapiti is a free, open-source DAST (Dynamic Application Security Testing) tool written in Python. It performs black-box scanning: it has no access to source code and tests the running application the same way an attacker would. Wapiti crawls web pages, extracts forms, parameters, and entry points, then injects attack payloads to detect vulnerabilities.',
        whatItDoes: 'Wapiti attacks web applications to detect SQL injection, XSS (reflected, stored, DOM), CSRF, XXE, SSRF, open redirects, path traversal, file inclusion, command injection, LDAP injection, XPath injection, and more. Each attack module is independent and can be enabled or disabled. Wapiti also detects weak SSL/TLS configurations, server misconfigurations, and dangerous HTTP methods.',
        prerequisites: [
            'Python 3.10 or newer',
            'uv installed (or pip)',
            'Network access to the target application',
            'The application must be running: this is a dynamic scanner',
        ],
        outputExplainer: 'The JSON report contains an array of vulnerabilities, each with: category, curl command to reproduce, HTTP request and response, parameter name, and a description. Import this JSON file into Vulnesis via the Upload button in the Sources section.',
        sections: [
            {
                heading: 'Selecting attack modules',
                body: 'Wapiti ships with 30+ attack modules. Use <code>--list-modules</code> to see all available modules. Specify individual modules with <code>-m</code> to speed up targeted scans.',
                code: `# List all available modules
uv run --with wapiti3 wapiti --list-modules

# Run only SQL injection and XSS modules
uv run --with wapiti3 wapiti -u https://example.com/ -m "sql,xss" -f json -o wapiti-report.json`,
                codeLanguage: 'bash',
            },
            {
                heading: 'Authentication',
                body: 'Wapiti supports HTTP Basic, Digest, and form-based authentication. Load session cookies from Chrome or Firefox directly, or supply a JSON cookie file.',
                code: `# HTTP Basic auth
uv run --with wapiti3 wapiti -u https://example.com/ \
  --auth-cred "admin%password" --auth-type basic \
  -f json -o wapiti-report.json

# Load cookies from Firefox
uv run --with wapiti3 wapiti -u https://example.com/ \
  -c firefox -f json -o wapiti-report.json`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Limit scan depth and time', code: `uv run --with wapiti3 wapiti -u https://example.com/ -d 3 --max-scan-time 300 -f json -o wapiti-report.json` },
            { title: 'Scan via proxy (Burp Suite)', code: `uv run --with wapiti3 wapiti -u https://example.com/ -p http://127.0.0.1:8080 -f json -o wapiti-report.json` },
        ],
        ciSnippet: `name: DAST – Wapiti
on:
  schedule:
    - cron: '0 2 * * 1'
  workflow_dispatch:
jobs:
  wapiti:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - name: Install uv
        uses: astral-sh/setup-uv@v4
      - name: Run Wapiti scan
        run: |
          uv run --with wapiti3 wapiti \
            -u \${{ secrets.TARGET_URL }} \
            --scope folder -f json -o wapiti-report.json
      - name: Upload report
        run: vulnesis upload --file wapiti-report.json`,
        troubleshooting: [
            { title: 'ModuleNotFoundError for wapiti', solution: 'The PyPI package is named wapiti3, not wapiti. Use uv run --with wapiti3 or pip install wapiti3.' },
            { title: 'Scan completes with zero vulnerabilities', solution: 'Check that the target URL is reachable and that Wapiti can crawl it. Add -v 2 for verbose output. If authentication is required, configure cookies or credentials first.' },
            { title: 'SSL certificate verification errors', solution: 'Use --verify-ssl 0 to disable certificate validation for internal/staging environments.' },
        ],
    },


    {
        name: 'Arachni',
        slug: 'arachni',
        iconSlug: 'arachni',
        type: 'saas',
        formats: ['JSON', 'XML', 'HTML'],
        tagline: 'Web application security scanner framework with headless browser support',
        description: 'Integrate Arachni with Vulnesis. Run Arachni scans via the CLI or web UI and export findings in JSON format for upload to Vulnesis.',
        keywords: 'Arachni, DAST, web security scanner, Vulnesis',
        docsUrl: 'https://www.arachni-scanner.com/wiki',
        overview: 'Arachni is a Ruby-based web application security framework with support for headless browsers, form detection, authentication, and a comprehensive check library. It can be controlled via CLI, Web UI, or REST API. Note: Arachni is no longer actively maintained (last release 2016). Consider OWASP ZAP or Nuclei as modern alternatives.',
        whatItDoes: 'Arachni crawls web applications and runs security checks for XSS, SQL injection, file inclusion, CSRF, session fixation, and more. Results are exportable in JSON, XML, and HTML formats. The REST API enables programmatic scan control and report retrieval.',
        saasExportSteps: [
            'Download Arachni from the GitHub releases page.',
            'Run a scan: arachni https://example.com --report-save-path=arachni-report.afr',
            'Convert the report to JSON: arachni_reporter arachni-report.afr --reporter=json:outfile=arachni-report.json',
            'Upload to Vulnesis: vulnesis upload --file arachni-report.json',
        ],
        saasExportCommand: `# Run scan and save report
arachni https://example.com \
  --report-save-path=arachni-report.afr

# Convert to JSON
arachni_reporter arachni-report.afr \
  --reporter=json:outfile=arachni-report.json

# Upload to Vulnesis
vulnesis upload --file arachni-report.json`,
        troubleshooting: [
            { title: 'Arachni is no longer maintained', solution: "Arachni\'s last release was in 2016. For modern DAST, use OWASP ZAP (docker run ghcr.io/zaproxy/zaproxy:stable), Nuclei (go install github.com/projectdiscovery/nuclei/v3/cmd/nuclei@latest), or StackHawk." },
        ],
    },


    {
        name: 'W3AF',
        slug: 'w3af',
        iconSlug: 'w3af',
        type: 'cli',
        language: 'Python',
        formats: ['XML', 'HTML', 'CSV'],
        tagline: 'Modular web application attack and audit framework with 200+ vulnerability detectors',
        description: "Integrate W3AF with Vulnesis via Docker. Use W3AF\'s extensible plugin architecture to detect SQL injection, XSS, CSRF, and 200+ other vulnerability classes. Export XML reports for ingestion.",
        keywords: 'W3AF, DAST, web attack framework, Python, SQL injection, XSS, vulnerability scanner, Vulnesis',
        docsUrl: 'https://docs.w3af.org/',
        repoUrl: 'https://github.com/andresriancho/w3af',
        installMethod: 'docker',
        installCommand: `# Recommended: Docker image (avoids Python 2.7 dependency issues)
docker pull andresriancho/w3af

# Note: W3AF requires Python 2.7 (EOL). Docker is the recommended approach.`,
        installNotes: 'W3AF requires Python 2.7, which is end-of-life. The Docker image is the recommended approach as it encapsulates all dependencies. Mount a host directory to retrieve reports. W3AF is best run with a profile (scan configuration) file.',
        scanCommand: `# Run via Docker with a profile file
docker run --rm \
  -v "$(pwd)/reports:/root/w3af-shared" \
  andresriancho/w3af ./w3af_console -s /root/w3af-shared/scan.w3af

# Create scan.w3af profile:
# plugins output xml_file
# output config xml_file
# set output_file /root/w3af-shared/report.xml
# back
# target
# set target https://example.com/
# back
# start`,
        scanExplainer: 'W3AF uses a profile-based workflow. Create a <code>.w3af</code> script file that configures the output plugin (<code>xml_file</code>), sets the target URL, and calls <code>start</code>. The scanner crawls and attacks the application, writing findings to the XML file.',
        scanLanguage: 'bash',
        overview: 'W3AF (Web Application Attack and Audit Framework) is an open-source Python security scanner that detects over 200 web application vulnerability types through a plugin architecture. It separates discovery plugins (crawling) from audit plugins (attack) and output plugins (reporting), making it highly configurable. Note: the project requires Python 2.7 (EOL 2020): use Docker for reliable operation.',
        whatItDoes: 'W3AF crawls web applications and uses audit plugins to probe for SQL injection, XSS, CSRF, path traversal, file inclusion, remote code execution, and LDAP injection. Output plugins support XML, HTML, CSV, and text formats suitable for integration with vulnerability management platforms.',
        prerequisites: [
            'Docker installed (strongly recommended)',
            'Network access to the target application',
            'A .w3af scan profile file',
        ],
        advancedCommands: [
            { title: 'Run W3AF API server', code: `docker run --rm -p 5000:5000 andresriancho/w3af ./w3af_api -p password` },
        ],
        ciSnippet: `- name: Create W3AF profile
  run: |
    mkdir -p reports
    cat > scan.w3af << 'EOF'
    plugins output xml_file
    output config xml_file
    set output_file /root/w3af-shared/report.xml
    back
    target
    set target \${{ secrets.TARGET_URL }}
    back
    start
    EOF

- name: Run W3AF scan
  run: |
    docker run --rm \
      -v "\$(pwd)/reports:/root/w3af-shared" \
      -v "\$(pwd)/scan.w3af:/root/scan.w3af" \
      andresriancho/w3af ./w3af_console -s /root/scan.w3af

- name: Upload report
  run: vulnesis upload --file reports/report.xml`,
        troubleshooting: [
            { title: 'w3af_console hangs waiting for input', solution: 'Use the -s flag with a script file: w3af_console -s scan.w3af. Ensure the script ends with start and exit.' },
            { title: 'Python 2.7 dependency errors on bare metal', solution: 'W3AF requires Python 2.7 (EOL). Use the Docker image: it bundles all dependencies including the correct Python version.' },
        ],
    },


    {
        name: 'Bright Security',
        slug: 'bright-security',
        iconSlug: 'brightsecurity',
        type: 'saas',
        formats: ['SARIF', 'JSON'],
        tagline: 'Developer-centric DAST platform with repeater-based internal network scanning',
        description: 'Integrate Bright Security with Vulnesis. Run automated DAST scans against internal applications using the Bright repeater, export SARIF findings, and upload to Vulnesis.',
        keywords: 'Bright Security, NeuraLegion, DAST, developer security, repeater, API scanning, SARIF, Vulnesis',
        docsUrl: 'https://docs.brightsec.com/',
        overview: 'Bright Security (formerly NeuraLegion) is a DAST platform built for developers. Its key differentiator is the repeater, a lightweight agent that creates an encrypted tunnel from the Bright cloud to your internal network, enabling scanning of apps that are not publicly accessible. The CLI (<code>@brightsec/cli</code>) integrates directly into CI/CD pipelines.',
        whatItDoes: 'Bright scans web applications and APIs (REST, GraphQL, SOAP, gRPC) for OWASP Top 10, business logic flaws, and API-specific vulnerabilities. Findings are available in SARIF format for GitHub Code Scanning integration. Scans can be triggered via CLI, API, or native integrations with GitHub Actions, GitLab CI, Jenkins, and CircleCI.',
        prerequisites: [
            'Bright account at app.brightsec.com',
            'API token with scans:run, scans:read, and bot scopes',
            'Node.js 14+ (for the @brightsec/cli npm package)',
            'A registered repeater (for internal network scanning)',
        ],
        saasExportSteps: [
            'Complete a scan in the Bright Security dashboard.',
            'Navigate to the scan results and click Export.',
            'Choose JSON format for a summary export, or SARIF for GitHub Code Scanning integration.',
            'Download the file.',
            'Upload to Vulnesis via Upload → Select file.',
        ],
        saasExportCommand: `# Install Bright CLI
npm install @brightsec/cli -g

# Run a scan (crawler mode)
bright-cli scan:run \
  --token \${BRIGHT_API_TOKEN} \
  --name "CI Scan - $(date +%Y%m%d)" \
  --crawler \${TARGET_URL} \
  --project \${BRIGHT_PROJECT_ID} \
  --smart`,
        ciSnippet: `- name: Run HawkScan
  uses: NeuraLegion/run-scan@release
  with:
    api_token: \${{ secrets.BRIGHT_TOKEN }}
    hostname: app.brightsec.com
    name: "Bright Scan - \${{ github.sha }}"
    crawler: \${{ secrets.TARGET_URL }}

- name: Wait for any issue
  uses: NeuraLegion/wait-for@release
  with:
    api_token: \${{ secrets.BRIGHT_TOKEN }}
    hostname: app.brightsec.com
    scan: \${{ steps.start.outputs.id }}
    wait_for: any
    code_scanning_alerts: true
    github_token: \${{ secrets.GITHUB_TOKEN }}
    timeout: 600`,
        troubleshooting: [
            { title: 'Repeater fails to connect', solution: 'Ensure the repeater process is running (bright-cli repeater --token TOKEN --id REPEATER_ID) and outbound HTTPS to app.brightsec.com:443 is allowed from your internal network.' },
            { title: 'Scan returns zero findings on internal app', solution: 'Verify the repeater is registered and selected for the scan. Without a repeater, Bright cannot reach non-public hosts.' },
        ],
    },


    {
        name: 'StackHawk',
        slug: 'stackhawk',
        iconSlug: 'stackhawk',
        type: 'saas',
        formats: ['SARIF', 'JSON'],
        tagline: 'Developer-first API and application DAST scanning built for CI/CD',
        description: 'Integrate StackHawk with Vulnesis. Run HawkScan against your running application in CI/CD, export SARIF findings, and upload to Vulnesis for unified vulnerability management.',
        keywords: 'StackHawk, HawkScan, DAST, API security, CI/CD, SARIF, GitHub Actions, Vulnesis',
        docsUrl: 'https://docs.stackhawk.com/',
        prerequisites: [
            'StackHawk account at app.stackhawk.com',
            'HAWK_API_KEY secret configured in CI/CD',
            'Application ID from the StackHawk dashboard',
            'Running application reachable from CI runner',
            'stackhawk.yml configuration file in repo root',
        ],
        saasExportSteps: [
            'Configure stackhawk.yml in your repository root with your applicationId and target host.',
            'Run HawkScan via Docker or the hawk CLI.',
            'StackHawk automatically uploads results to the dashboard.',
            'In GitHub Actions, set the github-token input to enable SARIF upload to GitHub Code Scanning.',
            'Download the SARIF file from GitHub Code Scanning or retrieve JSON results from the StackHawk API.',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# stackhawk.yml
app:
  applicationId: YOUR_APP_ID
  env: Development
  host: http://localhost:3000

# Run scan with Docker
docker run --rm \
  -v "$(pwd):/hawk:rw" \
  -e API_KEY=\${HAWK_API_KEY} \
  --network host \
  -t stackhawk/hawkscan:latest`,
        sections: [
            {
                heading: 'stackhawk.yml configuration',
                body: 'The stackhawk.yml file configures your application ID, environment, and target URL. Place it in the repository root alongside your code.',
                code: `# stackhawk.yml
app:
  applicationId: YOUR_APP_UUID
  env: Development
  host: http://localhost:3000
  autoPolicy: true
  autoInputVectors: true`,
                codeLanguage: 'yaml',
                codeFilename: 'stackhawk.yml',
            },
        ],
        ciSnippet: `- name: Start your application
  run: docker compose up -d

- name: Wait for app
  run: sleep 10

- name: Run HawkScan
  uses: stackhawk/hawkscan-action@v2
  with:
    apiKey: \${{ secrets.HAWK_API_KEY }}
    codeScanningAlerts: true
    githubToken: \${{ secrets.GITHUB_TOKEN }}`,
        troubleshooting: [
            { title: 'HawkScan cannot reach localhost', solution: 'Use --network host in Docker or ensure the application is bound to 0.0.0.0. In GitHub Actions, services run on the same network as the runner when using runs-on: ubuntu-latest.' },
            { title: 'stackhawk.yml not found', solution: 'The configuration file must be in the directory mounted as /hawk. Mount the repository root: -v "$(pwd):/hawk:rw".' },
        ],
    },


    {
        name: 'Rapid7 AppSpider',
        slug: 'rapid7-appspider',
        iconSlug: 'rapid7',
        type: 'saas',
        formats: ['XML', 'SARIF'],
        tagline: 'Enterprise DAST from Rapid7 (now InsightAppSec)',
        description: 'Integrate Rapid7 AppSpider / InsightAppSec with Vulnesis. Export vulnerability findings via the InsightAppSec REST API and upload to Vulnesis.',
        keywords: 'Rapid7, AppSpider, InsightAppSec, DAST, enterprise web scanning, Vulnesis',
        docsUrl: 'https://docs.rapid7.com/insightappsec/',
        overview: "Rapid7 AppSpider (now InsightAppSec) is Rapid7\'s enterprise DAST platform for web application scanning. It is built on the InsightAppSec cloud platform and provides a REST API for programmatic scan management and findings export. InsightAppSec scans web applications for OWASP Top 10 and hundreds of additional vulnerability types.",
        whatItDoes: 'InsightAppSec performs authenticated web application scanning with a record-and-replay approach for complex authentication flows. Findings include CVE references, attack details, and CVSS scores. The REST API provides full access to apps, scans, scan configs, and vulnerabilities for automation.',
        saasExportSteps: [
            'Log in to InsightAppSec at insight.rapid7.com.',
            'Create an App and Scan Config for your target.',
            'Trigger a scan via the UI or REST API.',
            'Retrieve findings: GET https://us.api.insight.rapid7.com/ias/v1/vulnerabilities',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Export vulnerabilities via InsightAppSec REST API
curl -s "https://us.api.insight.rapid7.com/ias/v1/vulnerabilities" \
  -H "X-Api-Key: \${RAPID7_API_KEY}" \
  -H "Accept: application/json" > ias-vulns.json

vulnesis upload --file ias-vulns.json`,
        troubleshooting: [
            { title: 'API key authentication', solution: 'Generate an API key from the Insight Platform at insight.rapid7.com → API Keys. Use the X-Api-Key header, not Bearer token.' },
        ],
    },


    {
        name: 'Qualys WAS',
        slug: 'qualys-was',
        iconSlug: 'qualys',
        type: 'saas',
        formats: ['JSON', 'XML', 'PDF'],
        tagline: 'Qualys Web Application Scanning for continuous web app vulnerability detection',
        description: 'Integrate Qualys WAS with Vulnesis. Export scan findings from Qualys Web Application Scanning as JSON via the WAS API or GitHub Actions integration, then upload to Vulnesis.',
        keywords: 'Qualys, WAS, web application scanning, DAST, cloud security, API, Vulnesis',
        docsUrl: 'https://docs.qualys.com/en/was/',
        overview: 'Qualys Web Application Scanning (WAS) is a cloud-based DAST service that continuously discovers and tests web applications. It integrates with the broader Qualys Cloud Platform for unified asset management, vulnerability tracking, and compliance reporting.',
        whatItDoes: 'Qualys WAS crawls and audits web applications for OWASP Top 10 vulnerabilities, custom SQL injection and XSS payloads, authentication bypass, sensitive data exposure, and more. Scans can be scheduled or triggered via API. Results integrate with Qualys VMDR for unified remediation workflows.',
        saasExportSteps: [
            'Log in to the Qualys Cloud Platform and navigate to WAS.',
            'Select a completed scan from the Scans list.',
            'Click Actions → Generate Report.',
            'Choose report format: PDF, XML, or export raw scan data as JSON via the API.',
            'For automated export, use the Qualys WAS GitHub Actions integration (see CI snippet).',
            'Download the report and upload to Vulnesis via Upload → Select file.',
        ],
        saasExportCommand: `# Launch scan via Qualys WAS API v3
curl -s -X POST \
  -H "Content-Type: application/json" \
  -H "Authorization: Basic $(echo -n "\${QUALYS_USER}:\${QUALYS_PASS}" | base64)" \
  "https://qualysapi.qualys.com/qps/rest/3.0/launch/was/wasscan" \
  -d '{"ServiceRequest":{"data":{"WasScan":{"type":"VULNERABILITY","target":{"webApp":{"id":"\${WAS_APP_ID}}}}}}}}' \
  -o scan-response.json`,
        ciSnippet: `- name: Run Qualys WAS scan
  uses: Qualys/github-action-qwas@v1
  with:
    QUALYS_APISERVER: \${{ secrets.QUALYS_APISERVER }}
    QUALYS_USERNAME: \${{ secrets.QUALYS_USERNAME }}
    QUALYS_PASSWORD: \${{ secrets.QUALYS_PASSWORD }}
    APP_ID: \${{ secrets.QUALYS_APP_ID }}
    WAIT_FOR_RESULT: true

- name: Upload report
  run: vulnesis upload --file Qualys_WAS_Scan_Result.json`,
        troubleshooting: [
            { title: 'Scan does not start: APP_ID not found', solution: 'The APP_ID refers to the Qualys WAS web application ID, not a target URL. Create the web application asset in the Qualys WAS portal first.' },
            { title: 'API rate limiting', solution: 'Qualys API has rate limits. Use pagination and add sleep between requests. The Qualys Python SDK handles rate limiting automatically.' },
        ],
    },


    {
        name: 'Aptori',
        slug: 'aptori',
        iconSlug: 'aptori',
        type: 'saas',
        formats: ['SARIF', 'JSON'],
        tagline: 'AI-driven API security testing with autonomous attack generation',
        description: 'Integrate Aptori with Vulnesis. Use the Aptori platform to autonomously test API security and export SARIF findings for upload to Vulnesis.',
        keywords: 'Aptori, API security, DAST, autonomous testing, SARIF, Vulnesis',
        docsUrl: 'https://docs.aptori.dev/',
        overview: 'Aptori is an AI-powered API security testing platform that autonomously generates and executes security tests against your APIs. It discovers API endpoints, generates realistic test cases using AI, and identifies business logic vulnerabilities, authentication bypasses, and injection flaws that traditional scanners miss.',
        whatItDoes: "Aptori creates a semantic model of your API from OpenAPI specs or by observing API traffic, then generates targeted attacks based on the API's business logic. It finds authentication bypass, authorization flaws, injection vulnerabilities, and sensitive data exposure. Results are exportable in SARIF format.",
        saasExportSteps: [
            'Create an account at aptori.dev.',
            'Add your API target and provide OpenAPI specification.',
            'Run an automated security test.',
            'Export findings as SARIF from the Aptori dashboard.',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Export via Aptori CLI
aptori scan \
  --base-url https://api.example.com \
  --spec openapi.yaml \
  --format sarif \
  --output aptori-findings.sarif

vulnesis upload --file aptori-findings.sarif`,
        troubleshooting: [
            { title: 'OpenAPI spec validation errors', solution: 'Aptori works best with valid OpenAPI 3.0+ specifications. Validate your spec with spectral lint before using it with Aptori. Incomplete specs may limit test coverage.' },
        ],
    },

    // ── MAST: Mobile Application Security Testing ──────────────────────


    {
        name: 'MobSF',
        slug: 'mobsf',
        iconSlug: 'mobsf',
        type: 'cli',
        language: 'Python',
        formats: ['JSON', 'PDF'],
        tagline: 'All-in-one mobile app security framework for Android, iOS, and Windows apps',
        description: 'Integrate MobSF with Vulnesis. Run Mobile Security Framework via Docker to perform static and dynamic analysis on APK and IPA files, then export JSON findings for upload to Vulnesis.',
        keywords: 'MobSF, mobile security, Android, iOS, APK, IPA, static analysis, dynamic analysis, Vulnesis',
        docsUrl: 'https://mobsf.github.io/docs/',
        repoUrl: 'https://github.com/MobSF/Mobile-Security-Framework-MobSF',
        installMethod: 'docker',
        installCommand: `docker pull opensecurity/mobile-security-framework-mobsf:latest
docker run -it --rm -p 8000:8000 opensecurity/mobile-security-framework-mobsf:latest`,
        installNotes: 'MobSF runs as a web server on port 8000. The REST API is enabled by default. Find your API key at the bottom of the web UI homepage (http://localhost:8000). For static analysis only, no additional device configuration is needed.',
        scanCommand: `# Get API key from MobSF web UI homepage
API_KEY="your_api_key_here"

# Upload APK and run static analysis via REST API
FILE_HASH=$(curl -s -F "file=@app.apk" \
  -H "Authorization: \${API_KEY}" \
  http://localhost:8000/api/v1/upload | jq -r '.hash')

# Trigger scan
curl -s -F "hash=\${FILE_HASH}" \
  -H "Authorization: \${API_KEY}" \
  http://localhost:8000/api/v1/scan

# Export JSON report
curl -s \
  -H "Authorization: \${API_KEY}" \
  "http://localhost:8000/api/v1/report_json?hash=\${FILE_HASH}" \
  -o mobsf-report.json`,
        scanExplainer: 'MobSF decompiles the APK/IPA, analyses the manifest, code, and resources for security issues, then generates a comprehensive JSON report. The hash returned by the upload step is used in all subsequent API calls.',
        scanLanguage: 'bash',
        overview: 'Mobile Security Framework (MobSF) is an automated, all-in-one mobile application security testing tool for Android, iOS, and Windows Phone apps. It performs both static analysis (code review, manifest analysis) and dynamic analysis (runtime behaviour, network traffic, API calls) through a web interface and REST API.',
        whatItDoes: 'MobSF analyses mobile app binaries for hardcoded secrets, insecure data storage, weak cryptography, exported components, permission misuse, SSL pinning bypass, and hundreds of other mobile-specific security issues. The REST API makes it fully automatable in CI/CD pipelines.',
        prerequisites: [
            'Docker installed',
            'jq for JSON parsing (apt install jq / brew install jq)',
            'The APK, IPA, or APPX file to scan',
        ],
        outputExplainer: 'The JSON report from <code>/api/v1/report_json</code> contains app metadata, permissions analysis, certificate details, manifest analysis, code analysis findings with severity, binary analysis, and a numeric security score. Upload this JSON file to Vulnesis.',
        ciSnippet: `- name: Start MobSF
  run: |
    docker run -d --name mobsf -p 8000:8000 \
      opensecurity/mobile-security-framework-mobsf:latest
    sleep 30

- name: Run MobSF scan
  env:
    MOBSF_API_KEY: \${{ secrets.MOBSF_API_KEY }}
  run: |
    HASH=$(curl -s -F "file=@app.apk" \
      -H "Authorization: \${MOBSF_API_KEY}" \
      http://localhost:8000/api/v1/upload | jq -r '.hash')
    curl -s -F "hash=\${HASH}" -H "Authorization: \${MOBSF_API_KEY}" \
      http://localhost:8000/api/v1/scan
    curl -s -H "Authorization: \${MOBSF_API_KEY}" \
      "http://localhost:8000/api/v1/report_json?hash=\${HASH}" \
      -o mobsf-report.json

- name: Upload report
  run: vulnesis upload --file mobsf-report.json`,
        troubleshooting: [
            { title: 'API key not found in curl output', solution: 'Navigate to http://localhost:8000 in a browser, the REST API key is displayed on the home page. Set it as a Docker environment variable with -e MOBSF_API_KEY=your_key for CI pipelines.' },
            { title: 'Upload fails with 400 Bad Request', solution: 'MobSF only accepts APK, IPA, and similar mobile binary formats. Ensure you are uploading a supported file type.' },
        ],
    },


    {
        name: 'MobSFScan',
        slug: 'mobsfscan',
        iconSlug: 'mobsf',
        type: 'cli',
        language: 'Python',
        formats: ['SARIF', 'JSON', 'HTML'],
        tagline: 'Fast static SAST scanner for Android and iOS source code using MobSF rules',
        description: 'Integrate MobSFScan with Vulnesis. Scan Android (Java/Kotlin) and iOS (Swift/Objective-C) source code for insecure patterns using MobSF rules powered by semgrep, then upload SARIF findings.',
        keywords: 'MobSFScan, mobile SAST, Android, iOS, Kotlin, Swift, semgrep, SARIF, Vulnesis',
        docsUrl: 'https://github.com/MobSF/mobsfscan',
        repoUrl: 'https://github.com/MobSF/mobsfscan',
        installMethod: 'uv',
        installCommand: `# Recommended: ephemeral run
uv run --with mobsfscan mobsfscan --version

# Or install globally
pip install mobsfscan`,
        installNotes: "MobSFScan is distributed on PyPI as <code>mobsfscan</code>. It uses semgrep and libsast under the hood to match MobSF\'s curated rule set. Requires Python 3.7+. No Android SDK or Xcode required: it works directly on source files.",
        scanCommand: `# Scan Android/iOS source directory with SARIF output
uv run --with mobsfscan mobsfscan /path/to/source \
  --sarif \
  --output results.sarif`,
        scanExplainer: '<code>--sarif</code> produces SARIF 2.1.0 output compatible with GitHub Code Scanning. <code>--output</code> writes results to a file; without it, output goes to stdout.',
        scanLanguage: 'bash',
        overview: 'MobSFScan is the lightweight, standalone static analysis component extracted from MobSF. It uses the MobSF rule set (powered by semgrep and libsast) to find insecure code patterns in Android and iOS source code. Unlike the full MobSF framework, MobSFScan requires no Docker, no server, and runs in seconds.',
        whatItDoes: 'MobSFScan detects hardcoded secrets, insecure API usage, weak cryptography, SQL injection risks, logging of sensitive data, insecure data storage patterns, exported components, and platform-specific security anti-patterns. Rules cover Java, Kotlin, Swift, and Objective-C.',
        prerequisites: [
            'Python 3.7+',
            'uv or pip installed',
            'Source code directory with Android or iOS files',
        ],
        advancedCommands: [
            { title: 'Force Android or iOS rules', code: `# Android only
uv run --with mobsfscan mobsfscan . --type android --sarif --output android.sarif` },
            { title: 'JSON output', code: `uv run --with mobsfscan mobsfscan . --json --output results.json` },
            { title: 'Fail CI on warnings', code: `uv run --with mobsfscan mobsfscan . --exit-warning --sarif --output results.sarif` },
        ],
        ciSnippet: `- name: Install uv
  uses: astral-sh/setup-uv@v4

- name: Run MobSFScan
  uses: MobSF/mobsfscan@main
  with:
    args: '. --sarif --output results.sarif || true'

- name: Upload to GitHub Code Scanning
  uses: github/codeql-action/upload-sarif@v3
  with:
    sarif_file: results.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: mobsfscan
    path: results.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'No findings on Swift or Objective-C files', solution: 'Pass --type ios explicitly. Auto-detection may not pick up iOS files in mixed-language repos.' },
            { title: 'semgrep version conflict', solution: 'MobSFScan pins to specific semgrep versions. Using uv run --with mobsfscan isolates dependencies and avoids conflicts with globally installed semgrep versions.' },
        ],
    },


    {
        name: 'Quixxi',
        slug: 'quixxi',
        iconSlug: 'quixxi',
        type: 'saas',
        formats: ['JSON', 'PDF'],
        tagline: 'Mobile app security scanning and protection platform',
        description: 'Integrate Quixxi with Vulnesis. Export mobile app security scan findings from Quixxi and upload to Vulnesis for mobile vulnerability management.',
        keywords: 'Quixxi, mobile security, Android, iOS, scanning, Vulnesis',
        docsUrl: 'https://quixxi.com/',
        overview: 'Quixxi is a mobile application security platform providing automated security scanning, shielding, and compliance analysis for Android and iOS apps. It scans APKs and IPAs for common mobile security vulnerabilities including insecure data storage, weak cryptography, authentication issues, and OWASP Mobile Top 10 findings.',
        whatItDoes: 'Quixxi analyses mobile app binaries and source code for security vulnerabilities, compliance violations (GDPR, HIPAA), and licence issues. Results are available as PDF reports and via the Quixxi dashboard. Use the API to retrieve findings in JSON format for Vulnesis integration.',
        saasExportSteps: [
            'Upload your APK or IPA to the Quixxi platform.',
            'Run a security scan from the Quixxi dashboard.',
            'Download the scan report in PDF or JSON format.',
            'Upload JSON findings to Vulnesis.',
        ],
        saasExportCommand: `# Export via Quixxi API
curl -s "https://api.quixxi.com/v1/scans/\${SCAN_ID}/report" \
  -H "Authorization: Bearer \${QUIXXI_API_KEY}" \
  -H "Accept: application/json" > quixxi-report.json

vulnesis upload --file quixxi-report.json`,
        troubleshooting: [
            { title: 'API access not configured', solution: 'Contact Quixxi support to enable API access for your account. Generate an API key from the Quixxi dashboard under Settings → API Keys.' },
        ],
    },


    {
        name: 'Ostorlab',
        slug: 'ostorlab',
        iconSlug: 'ostorlab',
        type: 'saas',
        formats: ['SARIF', 'JSON'],
        tagline: 'Mobile app security testing platform with automated DAST and SAST for iOS and Android',
        description: 'Integrate Ostorlab with Vulnesis. Export mobile app security findings from the Ostorlab platform via the API and upload to Vulnesis.',
        keywords: 'Ostorlab, mobile security, Android, iOS, DAST, SAST, Vulnesis',
        docsUrl: 'https://docs.ostorlab.co/',
        overview: 'Ostorlab is a mobile application security testing platform that provides automated static (SAST) and dynamic (DAST) analysis for Android and iOS applications. It runs on real devices to perform comprehensive testing including network traffic analysis, data storage inspection, and runtime behaviour monitoring.',
        whatItDoes: 'Ostorlab scans mobile app binaries for OWASP Mobile Top 10 vulnerabilities, performs dynamic analysis on real devices or emulators, and provides findings with proof-of-concept demonstrations. Results are available via the Ostorlab dashboard and REST API in JSON and SARIF formats.',
        saasExportSteps: [
            'Upload your APK or IPA to the Ostorlab platform.',
            'Configure and run a security scan.',
            'Export findings via the Ostorlab API.',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Export findings via Ostorlab API
curl -s "https://api.ostorlab.co/v1/scans/\${SCAN_ID}/findings" \
  -H "Authorization: Bearer \${OSTORLAB_API_KEY}" | jq '.' > ostorlab-findings.json

vulnesis upload --file ostorlab-findings.json`,
        troubleshooting: [
            { title: 'API rate limiting', solution: 'Ostorlab API has rate limits. Use pagination and cache results locally. Contact Ostorlab support for increased rate limits if needed.' },
        ],
    },


    {
        name: 'Appknox',
        slug: 'appknox',
        iconSlug: 'appknox',
        type: 'saas',
        formats: ['JSON', 'PDF', 'CSV'],
        tagline: 'Enterprise mobile app security testing with automated VAPT',
        description: 'Integrate Appknox with Vulnesis. Export mobile app security findings via the Appknox API and upload to Vulnesis for mobile vulnerability management.',
        keywords: 'Appknox, mobile security, VAPT, Android, iOS, enterprise, Vulnesis',
        docsUrl: 'https://docs.appknox.com/',
        overview: 'Appknox is an enterprise mobile application security testing platform providing automated VAPT (Vulnerability Assessment and Penetration Testing) for Android and iOS applications. It combines static analysis, dynamic analysis, API testing, and manual penetration testing workflows in a single platform.',
        whatItDoes: 'Appknox scans mobile apps for 100+ security vulnerabilities across OWASP Mobile Top 10, GDPR compliance, PCI DSS, and HIPAA. Results include risk ratings, detailed remediation guidance, and compliance mapping. The Appknox REST API provides programmatic access to scan results for integration with Vulnesis.',
        saasExportSteps: [
            'Log in to the Appknox dashboard and navigate to your app.',
            'Run a security analysis (static, dynamic, or API).',
            'Export findings via the Appknox API.',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Export findings via Appknox API
curl -s "https://api.appknox.com/api/v2/files/\${FILE_ID}/analyses/" \
  -H "Authorization: Token \${APPKNOX_TOKEN}" \
  -H "Accept: application/json" | jq '.' > appknox-findings.json

vulnesis upload --file appknox-findings.json`,
        troubleshooting: [
            { title: 'Authentication failed', solution: 'Generate an API token from the Appknox dashboard under Settings → API. Use the token in the Authorization: Token header (not Bearer).' },
        ],
    },

    // ── Container & Image Scanning ─────────────────────────────────────

    {
        name: 'Trivy',
        slug: 'trivy',
        iconSlug: 'trivy',
        type: 'cli',
        formats: ['SARIF', 'CycloneDX', 'SPDX'],
        tagline: 'Comprehensive scanner for containers, filesystems, and IaC',
        description: 'Integrate Trivy with Vulnesis. Scan containers, filesystems, git repos, and infrastructure code for vulnerabilities, misconfigurations, secrets, and licenses.',
        keywords: 'Trivy, container, vulnerability, SARIF, CycloneDX, SPDX, Vulnesis',
        docsUrl: 'https://aquasecurity.github.io/trivy/',
        repoUrl: 'https://github.com/aquasecurity/trivy',
        installMethod: 'binary',
        installCommand: 'curl -sfL https://raw.githubusercontent.com/aquasecurity/trivy/main/contrib/install.sh | sh -s -- -b /usr/local/bin',
        installNotes: 'Trivy cannot be installed via <code>go install</code> on Go 1.26+ due to <code>encoding/json/v2</code> constraints in its dependency tree. Use the official install script (shown above), <code>brew install trivy</code> on macOS/Linux, or run it directly via Docker: <code>docker run --rm -v $(pwd):/workdir aquasec/trivy fs /workdir</code>.',
        scanCommand: 'trivy fs . --format sarif --output trivy.sarif',
        scanExplainer: '<code>trivy fs .</code> scans the current directory. Trivy automatically detects lockfiles (<code>package-lock.json</code>, <code>go.sum</code>, <code>Gemfile.lock</code>, <code>requirements.txt</code>, <code>pom.xml</code>, <code>Cargo.lock</code>, etc.) and IaC files (Terraform, CloudFormation, Kubernetes manifests, Dockerfiles). The <code>--format sarif</code> flag produces SARIF v2.1.0 output. Use <code>--severity CRITICAL,HIGH</code> to filter results by CVSS severity level, only findings at or above the specified levels are included.',
        scanLanguage: 'bash',
        overview: 'Trivy is <strong>Aqua Security\'s all-in-one security scanner</strong>. It scans container images, filesystems, git repositories, Kubernetes manifests, Terraform, and CloudFormation templates. It detects four categories of issues: <strong>vulnerabilities</strong> (CVEs in OS packages and language dependencies), <strong>misconfigurations</strong> (insecure IaC settings), <strong>exposed secrets</strong> (hardcoded credentials, API keys, tokens), and <strong>license violations</strong> (dependencies with non-compliant licenses). Trivy is fast because it uses a pre-built vulnerability database that downloads once and updates incrementally, no runtime API calls to slow down your scan.',
        whatItDoes: 'Trivy\'s <code>--scanners</code> flag controls what it looks for. <strong><code>vuln</code></strong> checks OS packages and language-level dependencies against the Trivy DB, which aggregates the NVD, GitHub Advisory Database, and OS-specific advisories (Alpine, Debian, Ubuntu, RHEL, Amazon Linux, etc.). <strong><code>misconfig</code></strong> checks IaC files against built-in policies: this includes all rules from the former <strong>tfsec</strong> project, which merged into Trivy. <strong><code>secret</code></strong> scans file contents for hardcoded credentials using regex patterns and entropy analysis. <strong><code>license</code></strong> checks dependency licenses against configurable allow/deny policies. By default, <code>trivy fs</code> enables <code>vuln</code>, <code>misconfig</code>, and <code>secret</code> scanners.',
        prerequisites: [
            'Docker (for container image scanning), or the Trivy binary installed locally',
        ],
        outputExplainer: 'SARIF results from vulnerability scans include the <strong>CVE ID</strong> (e.g., <code>CVE-2024-1234</code>), the package name and installed version, the fixed version (if a patch is available), the severity level (critical/high/medium/low), and the file where the vulnerable dependency is declared (e.g., <code>package-lock.json</code>, <code>go.sum</code>). Misconfiguration findings reference the <strong>policy ID</strong> (e.g., <code>AVD-AWS-0089</code>), the specific resource and line in the IaC file, and a description of the insecure setting with remediation guidance.',
        sections: [
            {
                heading: 'Scanning container images',
                body: '<code>trivy image</code> scans container images by pulling and extracting their layers. It works with Docker images (local or from registries), OCI archives (<code>.tar</code> files), and OCI image layouts. For private registries, Trivy respects <code>~/.docker/config.json</code> credentials. You can also scan images in CI without Docker by using the <code>--input</code> flag with a saved image tarball.',
                code: `# Scan a local Docker image
trivy image myapp:latest --format sarif --output trivy.sarif

# Scan from a registry (uses Docker credentials)
trivy image ghcr.io/myorg/myapp:v1.2.3 --format sarif --output trivy.sarif

# Scan an OCI archive (no Docker daemon needed)
docker save myapp:latest -o myapp.tar
trivy image --input myapp.tar --format sarif --output trivy.sarif

# Scan with all scanners enabled
trivy image myapp:latest --scanners vuln,misconfig,secret --format sarif --output trivy.sarif`,
                codeLanguage: 'bash',
            },
            {
                heading: 'Filtering results',
                body: 'Trivy provides several mechanisms to reduce noise and focus on actionable findings. <code>--severity</code> filters by CVSS severity level. <code>--ignore-unfixed</code> hides vulnerabilities that have no patched version available. These are real issues but cannot be resolved by updating. The <code>.trivyignore</code> file lets you permanently suppress specific CVEs or policy IDs that you have reviewed and accepted.',
                code: `# Only critical and high severity
trivy fs . --severity CRITICAL,HIGH --format sarif --output trivy.sarif

# Skip vulnerabilities without a fix
trivy fs . --ignore-unfixed --format sarif --output trivy.sarif

# Combine both filters
trivy fs . --severity CRITICAL,HIGH --ignore-unfixed --format sarif --output trivy.sarif

# Create a .trivyignore file for accepted risks
# Each line is a CVE ID or policy ID
cat > .trivyignore << 'IGNORE'
# Accepted: no fix available, mitigated by WAF
CVE-2023-44487
# Accepted: dev dependency only
CVE-2024-5678
IGNORE`,
                codeLanguage: 'bash',
            },
            {
                heading: 'Generating SBOMs',
                body: 'Trivy can produce <strong>CycloneDX</strong> and <strong>SPDX</strong> SBOMs alongside (or instead of) vulnerability reports. This is useful for compliance workflows, license auditing, and feeding other tools. The SBOM includes every detected package with its version, source file, and ecosystem. You can generate the SBOM once and scan it later with Trivy or other tools like Grype.',
                code: `# CycloneDX SBOM
trivy fs . --format cyclonedx --output bom.cdx.json

# SPDX SBOM
trivy fs . --format spdx-json --output bom.spdx.json

# SBOM from a container image
trivy image myapp:latest --format cyclonedx --output myapp-bom.cdx.json

# Generate SBOM and vulnerability report in one pipeline
trivy fs . --format cyclonedx --output bom.cdx.json
trivy fs . --format sarif --output trivy.sarif`,
                codeLanguage: 'bash',
            },
            {
                heading: 'Configuration scanning (IaC)',
                body: '<code>trivy config</code> scans infrastructure-as-code files for misconfigurations. It supports <strong>Terraform</strong> (<code>.tf</code>), <strong>CloudFormation</strong> (JSON/YAML), <strong>Kubernetes manifests</strong>, <strong>Helm charts</strong>, and <strong>Dockerfiles</strong>. The rules include all former <strong>tfsec</strong> policies (tfsec merged into Trivy) plus additional checks from the Aqua vulnerability database. Findings reference specific resources and line numbers, making them easy to fix.',
                code: `# Scan IaC files in the current directory
trivy config . --format sarif --output trivy-misconfig.sarif

# Scan only Terraform files
trivy config . --file-patterns "*.tf" --format sarif --output trivy-misconfig.sarif

# Scan a Helm chart directory
trivy config ./charts/myapp --format sarif --output helm-misconfig.sarif

# Combine IaC scanning with vulnerability scanning
trivy fs . --scanners vuln,misconfig --format sarif --output trivy.sarif`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Scan container image', code: 'trivy image myimage:latest --format sarif --output trivy.sarif' },
            { title: 'Filter by severity', code: 'trivy fs . --severity CRITICAL,HIGH --format sarif --output trivy.sarif' },
            { title: 'Ignore unfixed vulnerabilities', code: 'trivy fs . --ignore-unfixed --format sarif --output trivy.sarif' },
            { title: 'Scan for misconfigurations', code: 'trivy config . --format sarif --output trivy-misconfig.sarif' },
            { title: 'Generate CycloneDX SBOM', code: 'trivy fs . --format cyclonedx --output bom.cdx.json' },
            { title: 'Generate SPDX SBOM', code: 'trivy fs . --format spdx-json --output bom.spdx.json' },
            { title: 'Scan specific types only', code: '# Scan only vulnerabilities (skip misconfig, secrets, license)\ntrivy fs . --scanners vuln --format sarif --output trivy.sarif' },
        ],
        ciSnippet: `- name: Install Trivy
  run: |
    curl -sfL https://raw.githubusercontent.com/aquasecurity/trivy/main/contrib/install.sh | sh -s -- -b /usr/local/bin
- name: Run Trivy
  run: trivy fs . --severity CRITICAL,HIGH --format sarif --output trivy.sarif
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: trivy
    path: trivy.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Database download slow', solution: 'Set TRIVY_DB_REPOSITORY to a mirror, or use --skip-db-update with a pre-downloaded database.' },
            { title: 'Too many results', solution: 'Use --severity CRITICAL,HIGH to filter. Use --ignore-unfixed to skip vulnerabilities without patches.' },
            { title: 'go install fails', solution: 'Trivy cannot be installed via go install on Go 1.26+. Use the official install script or brew install trivy.' },
        ],
    },

    {
        name: 'Snyk Container',
        slug: 'snyk-container',
        iconSlug: 'snyk',
        type: 'saas',
        formats: ['SARIF', 'JSON'],
        tagline: 'Container vulnerability scanning from Snyk with fix advice and base image recommendations',
        description: 'Integrate Snyk Container with Vulnesis. Use the Snyk CLI to scan container images for OS and application CVEs, export SARIF findings, and upload to Vulnesis.',
        keywords: 'Snyk Container, SARIF, container, vulnerability, base image, Vulnesis',
        docsUrl: 'https://docs.snyk.io/scan-with-snyk/snyk-container',
        overview: 'Snyk Container scans Docker and OCI container images for vulnerabilities in both the operating system layers and application dependencies. It uniquely provides base image upgrade recommendations (showing which base image version would fix the most vulnerabilities) and generates CycloneDX SBOMs from images.',
        whatItDoes: "The <code>snyk container test</code> command pulls the image, analyses every layer\'s package manifest, correlates packages against Snyk\'s container vulnerability database, and exports SARIF findings. Base image recommendations show the minimal upgrade that eliminates the most CVEs. Snyk also generates CycloneDX SBOMs via <code>snyk container sbom</code>.",
        prerequisites: [
            'Snyk account (free tier available)',
            'SNYK_TOKEN environment variable or snyk auth',
            'Docker accessible on the PATH (for image pulling)',
        ],
        saasExportSteps: [
            'Install Snyk CLI: npm install -g snyk',
            'Authenticate: snyk auth or set SNYK_TOKEN',
            'Scan image: snyk container test myimage:latest --sarif-file-output=snyk-container.sarif',
            'Upload to Vulnesis: vulnesis upload --file snyk-container.sarif',
        ],
        saasExportCommand: `snyk container test myimage:latest \
  --sarif-file-output=snyk-container.sarif

vulnesis upload --file snyk-container.sarif`,
        ciSnippet: `- name: Snyk container scan
  run: |
    npm install -g snyk
    snyk container test myapp:\${{ github.sha }} \
      --sarif-file-output=snyk-container.sarif || true
  env:
    SNYK_TOKEN: \${{ secrets.SNYK_TOKEN }}

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: snyk-container
    path: snyk-container.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Cannot pull image', solution: 'Snyk Container needs Docker access to pull the image. Run docker login first for private registries, or use --username and --password flags.' },
            { title: 'Snyk container test exits with code 1', solution: 'Code 1 means vulnerabilities were found. Use || true in CI to continue. Adjust --severity-threshold=high to only fail on critical findings.' },
        ],
    },

    {
        name: 'Prisma Cloud',
        slug: 'prisma-cloud',
        iconSlug: 'paloalto',
        type: 'saas',
        formats: ['SARIF', 'JSON'],
        tagline: "Palo Alto Networks\' cloud native security platform with twistcli container scanning",
        description: 'Integrate Prisma Cloud with Vulnesis. Use twistcli to scan container images for vulnerabilities. Export SARIF and JSON results and upload to Vulnesis.',
        keywords: 'Prisma Cloud, Palo Alto, twistcli, container scanning, SARIF, JSON, cloud native, Vulnesis',
        docsUrl: 'https://docs.prismacloud.io/',
        saasExportSteps: [
            'Download twistcli from your Prisma Cloud Compute console → System → Utilities.',
            'Run twistcli: ./twistcli images scan --address $PCC_CONSOLE_URL --user $PCC_USER --password $PCC_PASS --details myimage:latest',
            'Two output files are produced: pcc_scan_results.json and pcc_scan_results.sarif.json.',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Download twistcli from your console
curl -k -u "\${PCC_USER}:\${PCC_PASS}" \
  "\${PCC_CONSOLE_URL}/api/v1/util/twistcli" -o twistcli
chmod +x twistcli

# Scan a container image
./twistcli images scan \
  --address "\${PCC_CONSOLE_URL}" \
  --user "\${PCC_USER}" \
  --password "\${PCC_PASS}" \
  --details \
  myimage:latest

# Outputs: pcc_scan_results.json + pcc_scan_results.sarif.json
vulnesis upload --file pcc_scan_results.sarif.json`,
        ciSnippet: `- name: Prisma Cloud scan
  id: scan
  uses: PaloAltoNetworks/prisma-cloud-scan@v1.5
  with:
    pcc_console_url: \${{ secrets.PCC_CONSOLE_URL }}
    pcc_user: \${{ secrets.PCC_USER }}
    pcc_pass: \${{ secrets.PCC_PASS }}
    image_name: myapp:\${{ github.sha }}

- name: Upload report
  if: \${{ !cancelled() }}
  uses: actions/upload-artifact@v6
  with:
    name: prisma-cloud
    path: \${{ steps.scan.outputs.sarif_file }}
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'twistcli fails with certificate error', solution: 'Add --skip-verify to twistcli if using a self-signed certificate on the Prisma Cloud Compute console.' },
            { title: 'SARIF upload fails when build is set to fail', solution: 'Use if: ${{ !cancelled() }} for the upload step: this ensures upload even when the scan step fails due to threshold violations.' },
        ],
    },

    {
        name: 'Wiz',
        slug: 'wiz',
        iconSlug: 'wiz',
        type: 'saas',
        formats: ['GraphQL API'],
        tagline: 'Agentless CNAPP whose findings Vulnesis ingests and then verifies inside your AWS account',
        description: 'Connect Wiz to Vulnesis with a read-only service account. Vulnesis ingests issues, cloud resources and vulnerability findings through the Wiz API, then checks each claim against the live AWS account with the Vulnesis probe.',
        keywords: 'Wiz, cloud security, CNAPP, Wiz API, service account, false positives, AWS, Vulnesis',
        docsUrl: 'https://win.wiz.io/reference/api-reference',
        overview: 'Wiz is an agentless cloud security platform: it builds a graph of an account from API snapshots and raises issues and vulnerability findings against the resources in it. Vulnesis connects to that graph through a read-only service account rather than through a file upload, so there is nothing to export and nothing to schedule.',
        whatItDoes: 'Vulnesis pulls three datasets from the Wiz API (cloud resources, issues and vulnerability findings) and stores each one as the vendor reported it. The Vulnesis probe, which runs as a Lambda inside your own AWS account, then resolves every claimed ARN against the live account and records a second, independent verdict: whether the deployed version is really below the fix, whether the resource still exists, or whether the evidence could not be read. Raw Wiz and the Vulnesis verdict stay separate rows, so a finding page shows both.',
        prerequisites: [
            'An AWS account already connected to Vulnesis: verification runs from inside it.',
            'Access to the Wiz console with permission to create a service account.',
        ],
        saasExportSteps: [
            'In the Wiz console, go to Settings → Service Accounts.',
            'Add a service account named for what it is, e.g. "Vulnesis AWS Cloudscan".',
            'Give it the admin:audit permission: read-only, and the only one required.',
            'Copy the Client ID and Client Secret.',
            'In Vulnesis, open Integrations → Wiz and paste them along with your tenant datacenter (the "us17" in your Wiz console URL).',
        ],
        saasExportCommand: `# What Vulnesis does with the credential, if you want to try it by hand.
# Nothing here is run on your machine as part of the integration.

# 1. Mint a token (the client secret never leaves Vulnesis)
WIZ_ACCESS_TOKEN=$(curl -s -X POST https://auth.app.wiz.io/oauth/token \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -d "grant_type=client_credentials&audience=wiz-api&client_id=$WIZ_CLIENT_ID&client_secret=$WIZ_CLIENT_SECRET" \
  | jq -r .access_token)

# 2. Query the tenant's own datacenter endpoint
curl -X POST https://api.$WIZ_TENANT_DATACENTER.wiz.io/graphql \
  -H "Authorization: Bearer $WIZ_ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"query":"query { issues(first: 1) { nodes { id severity status } } }"}'`,
        troubleshooting: [
            { title: 'Wiz rejects the client ID or secret', solution: 'Copy both again from Settings → Service Accounts. The secret is shown once at creation and cannot be read back afterwards.' },
            { title: 'The credential authenticates but every query is refused', solution: 'A service account without admin:audit still mints a token quite happily. Check the permission on the service account rather than the credential.' },
            { title: 'The tenant could not be reached', solution: 'The datacenter is the "us17" part of your Wiz console URL, not your organisation name. It selects api.<datacenter>.wiz.io.' },
            { title: 'Findings are ingested but nothing is verified', solution: 'Verification runs in your AWS account, so it needs the AWS integration connected and the probe redeployed with Wiz verification enabled. The Wiz drawer in Integrations offers that step.' },
        ],
    },

    {
        name: 'Qualys QScanner',
        slug: 'qualys-qscanner',
        iconSlug: 'qualys',
        type: 'saas',
        formats: ['SARIF', 'CycloneDX', 'SPDX', 'JSON'],
        tagline: 'Qualys container and CI/CD vulnerability scanning',
        description: 'Integrate Qualys container scanning with Vulnesis. Use the Qualys Cloud Agent or qscanner CLI to scan container images and export findings for Vulnesis.',
        keywords: 'Qualys, QScanner, container scanning, SARIF, CycloneDX, Vulnesis',
        docsUrl: 'https://www.qualys.com/apps/container-security/',
        overview: 'Qualys Container Security provides vulnerability scanning for container images and registries as part of the Qualys Cloud Platform. The qscanner CLI integrates with CI/CD pipelines to scan images and fail builds on policy violations. Results include CVE IDs, CVSS scores, and fix recommendations aligned with the Qualys vulnerability database.',
        whatItDoes: 'Qualys container scanning analyses each layer of a container image against the Qualys vulnerability database, generating findings with CVE IDs, severity ratings, affected package names, and patched versions. Integration with Qualys VMDR provides unified vulnerability management across containers, hosts, and cloud.',
        saasExportSteps: [
            'Log in to the Qualys Cloud Platform and navigate to Container Security.',
            'Configure the qscanner CLI with your Qualys credentials.',
            'Run: qscanner image myimage:latest',
            'Export results from the Qualys dashboard in JSON or CSV format.',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Export scan results via Qualys API
curl -u "$QUALYS_USER:$QUALYS_PASS" \
  "https://qualysapi.qualys.com/qps/rest/3.0/search/cs/vuln" \
  -H "Content-Type: application/json" \
  -d '{"ServiceRequest":{"preferences":{"limitResults":100}}}' \
  -o qualys-container-vulns.json

vulnesis upload --file qualys-container-vulns.json`,
        troubleshooting: [
            { title: 'qscanner not found', solution: 'Download the qscanner binary from the Qualys platform under Container Security → Getting Started → Download qscanner. Ensure it is in your PATH.' },
        ],
    },

    {
        name: 'Deepfence',
        slug: 'deepfence',
        iconSlug: 'deepfence',
        type: 'saas',
        formats: ['JSON'],
        tagline: 'Open-source CNAPP (ThreatMapper) for cloud native threat detection and vulnerability mapping',
        description: 'Integrate Deepfence ThreatMapper with Vulnesis. Deploy ThreatMapper to scan containers, Kubernetes, VMs, and serverless for vulnerabilities. Export JSON findings for upload to Vulnesis.',
        keywords: 'Deepfence, ThreatMapper, CNAPP, container security, Kubernetes, vulnerability management, JSON, Vulnesis',
        docsUrl: 'https://community.deepfence.io/threatmapper/docs/',
        repoUrl: 'https://github.com/deepfence/ThreatMapper',
        installMethod: 'docker',
        installCommand: `# Deploy ThreatMapper management console
wget https://github.com/deepfence/ThreatMapper/raw/release-2.5/deployment-scripts/docker-compose.yml
docker compose -f docker-compose.yml up --detach

# Console accessible at https://localhost after ~5 minutes`,
        installNotes: 'ThreatMapper has two components: the management console (web UI + API) and sensor agents deployed on monitored hosts. The console is deployed first, then agents connect to it. Multiarch images are available for both amd64 and arm64.',
        scanCommand: `# Authenticate to ThreatMapper REST API
TOKEN=$(curl -s -X POST https://localhost/deepfence/api/v2/auth/token \
  -H "Content-Type: application/json" \
  -d '{"api_token":"your_api_key"}' | jq -r '.access_token')

# Start vulnerability scan
curl -s -X POST https://localhost/deepfence/api/v2/scan/start \
  -H "Authorization: Bearer \${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"scan_type":"VulnerabilityScan","node_ids":[{"node_id":"node-id","node_type":"container_image"}]}'`,
        scanExplainer: 'ThreatMapper sensor agents continuously monitor workloads and report to the management console. Vulnerability scans are triggered via the UI or REST API. The scanner examines running containers, VMs, and Kubernetes pods.',
        scanLanguage: 'bash',
        overview: 'Deepfence ThreatMapper is an open-source CNAPP that maps threats across cloud environments. It provides runtime SBOM generation, vulnerability scanning, malware detection, secrets scanning, cloud compliance checks, and network topology visualisation, all in one open-source platform.',
        whatItDoes: 'ThreatMapper scans running workloads for CVEs in OS packages and application dependencies, generates runtime SBOMs, detects malware using YARA rules, finds exposed secrets, checks cloud compliance (CIS, SOC2, HIPAA, GDPR), and maps network connections to identify attack paths.',
        prerequisites: [
            'Docker and Docker Compose',
            '8 GB+ RAM for the management console',
            'Network access from agent hosts to the console',
        ],
        saasExportSteps: [
            'Deploy ThreatMapper console and sensor agents.',
            'Navigate to the console UI and trigger a vulnerability scan.',
            'Once complete, go to Vulnerabilities → Export.',
            'Choose JSON format and download.',
            'Upload to Vulnesis.',
        ],
        troubleshooting: [
            { title: 'Console takes too long to start', solution: 'The first startup takes 5–10 minutes as containers initialise. Check logs with docker compose logs -f.' },
            { title: 'Sensor agent cannot connect to console', solution: 'Ensure MGMT_CONSOLE_URL is the console IP (not localhost), port 443 is accessible, and DEEPFENCE_KEY is correct.' },
        ],
    },

    {
        name: 'Chainguard Apko',
        slug: 'chainguard-apko',
        iconSlug: 'chainguard',
        type: 'cli',
        language: 'Go',
        formats: ['SPDX', 'CycloneDX'],
        tagline: 'Build minimal, reproducible OCI container images with automatic SBOM generation',
        description: 'Integrate Chainguard apko with Vulnesis. Build minimal container images from APK packages and automatically generate SPDX SBOMs. Upload the SBOM to Vulnesis for supply chain tracking.',
        keywords: 'Chainguard, apko, SBOM, SPDX, CycloneDX, container image, reproducible builds, supply chain, Vulnesis',
        docsUrl: 'https://edu.chainguard.dev/open-source/build-tools/apko/',
        repoUrl: 'https://github.com/chainguard-dev/apko',
        installMethod: 'go',
        installCommand: `# Install via Go
go install chainguard.dev/apko@latest

# macOS via Homebrew
brew install apko`,
        installNotes: 'apko builds container images by composing pre-built APK packages. Every build automatically generates one SBOM file per target architecture in SPDX-JSON format: <code>sbom-amd64.spdx.json</code>. When publishing to a registry with <code>apko publish</code>, the SBOM is attached as an OCI image attestation.',
        scanCommand: `# Build a container image from apko.yaml
# SBOM is automatically generated as sbom-<arch>.spdx.json
apko build apko.yaml myapp:latest myapp.tar

# Load into Docker
docker load < myapp.tar

# Upload SBOM to Vulnesis
vulnesis upload --file sbom-amd64.spdx.json`,
        scanExplainer: 'Every successful apko build automatically generates one SBOM file per target architecture in SPDX-JSON format. The SBOM describes every APK package included in the image with package names, versions, and provenance. When publishing to a registry with <code>apko publish</code>, the SBOM is attached as an OCI image attestation.',
        scanLanguage: 'bash',
        overview: 'apko is a tool for building OCI container images from APK packages directly, without a Dockerfile or build environment. Images built with apko are minimal (often < 5 MB), fully reproducible (same inputs always produce bitwise-identical outputs), and automatically include a complete SPDX SBOM. It is designed for building distroless-style base images.',
        whatItDoes: 'apko composes container images by installing APK packages into an OCI image layer, generating metadata, and optionally publishing to a registry. Every build produces an SPDX SBOM capturing the exact packages and versions included. The companion tool melange can build APK packages from source code, enabling a complete, auditable supply chain.',
        prerequisites: [
            'Go 1.21+ (if installing from source), or Docker/Homebrew',
            'An apko.yaml configuration file defining packages and image settings',
        ],
        sections: [
            {
                heading: 'Example apko.yaml configuration',
                body: 'An apko.yaml file describes the packages to install, entrypoint, and target architectures. It is declarative and version-controllable.',
                code: `# apko.yaml
contents:
  packages:
    - alpine-base
    - python3
    - py3-pip

entrypoint:
  command: /usr/bin/python3

accounts:
  run-as: 1000

archs:
  - amd64
  - arm64`,
                codeLanguage: 'yaml',
                codeFilename: 'apko.yaml',
            },
        ],
        ciSnippet: `- name: Install apko
  run: go install chainguard.dev/apko@latest

- name: Build image and generate SBOM
  run: apko build apko.yaml myapp:\${{ github.sha }} myapp.tar

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: chainguard-apko
    path: sbom-amd64.spdx.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'APK package not found during build', solution: 'Check that the repository URL and package name are correct in apko.yaml. Use the Alpine package search at pkgs.alpinelinux.org to find the exact package name.' },
            { title: 'Non-reproducible builds', solution: 'Pin package versions explicitly in apko.yaml using the @version syntax. Unpinned packages use latest, which changes over time.' },
        ],
    },

    {
        name: 'KubeClarity',
        slug: 'kubeclarity',
        iconSlug: 'kubernetes',
        type: 'cli',
        language: 'Go',
        formats: ['CycloneDX', 'SPDX', 'JSON'],
        tagline: 'Kubernetes SBOM generation and vulnerability scanning for container images',
        description: 'Integrate KubeClarity with Vulnesis. Generate CycloneDX or SPDX SBOMs from container images and scan them for vulnerabilities using Grype or Trivy. Upload to Vulnesis.',
        keywords: 'KubeClarity, Kubernetes, SBOM, CycloneDX, SPDX, Grype, Trivy, vulnerability scanning, Vulnesis',
        docsUrl: 'https://openclarity.github.io/kubeclarity/',
        repoUrl: 'https://github.com/openclarity/kubeclarity',
        installMethod: 'binary',
        installCommand: `# Download kubeclarity-cli binary
curl -sL https://github.com/openclarity/kubeclarity/releases/latest/download/kubeclarity-cli-linux-amd64 -o kubeclarity-cli
chmod +x kubeclarity-cli
sudo mv kubeclarity-cli /usr/local/bin/`,
        installNotes: 'KubeClarity has two components: the <code>kubeclarity-cli</code> standalone tool for CI/CD use, and the full Kubernetes platform (Helm) for cluster-wide runtime scanning. The CLI supports Syft for SBOM generation and Grype/Trivy for vulnerability scanning.',
        scanCommand: `# Generate SBOM (CycloneDX JSON)
ANALYZER_LIST="syft" kubeclarity-cli analyze \
  --input-type image nginx:latest \
  -o nginx.sbom

# Scan SBOM for vulnerabilities (Grype)
SCANNERS_LIST="grype" kubeclarity-cli scan \
  nginx.sbom --input-type sbom`,
        scanExplainer: 'KubeClarity first analyses an image or directory to generate an SBOM using the configured analyser (Syft), then scans the SBOM for vulnerabilities using the configured scanner (Grype, Trivy). The two-step process means you generate the SBOM once and can scan it multiple times.',
        scanLanguage: 'bash',
        overview: 'KubeClarity (by OpenClarity) is a tool for detecting and managing SBOMs and vulnerabilities in container images and filesystems. It orchestrates multiple SBOM generators and vulnerability scanners, designed for both CI/CD pipeline integration and runtime cluster scanning on Kubernetes.',
        whatItDoes: 'KubeClarity generates SBOMs in CycloneDX-JSON, CycloneDX-XML, SPDX-JSON, SPDX-TV, and Syft-JSON formats. It then scans these SBOMs using Grype, Trivy, or Dependency-Track for vulnerability data. When deployed on Kubernetes, it continuously scans running workloads.',
        prerequisites: [
            'Docker (for image scanning)',
            'kubeclarity-cli binary in PATH',
        ],
        advancedCommands: [
            { title: 'Generate SPDX SBOM', code: `ANALYZER_LIST="syft" ANALYZER_OUTPUT_FORMAT="spdx-json" kubeclarity-cli analyze --input-type image myimage:latest -o myimage.spdx.json` },
        ],
        ciSnippet: `- name: Install kubeclarity-cli
  run: |
    curl -sL https://github.com/openclarity/kubeclarity/releases/latest/download/kubeclarity-cli-linux-amd64 -o kubeclarity-cli
    chmod +x kubeclarity-cli

- name: Generate SBOM and scan
  run: |
    ANALYZER_LIST="syft" ./kubeclarity-cli analyze \
      --input-type image myapp:\${{ github.sha }} -o myapp.sbom.json
    SCANNERS_LIST="grype" ./kubeclarity-cli scan myapp.sbom.json --input-type sbom

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: kubeclarity
    path: myapp.sbom.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'ANALYZER_LIST: syft not found', solution: 'The analyser plugins are embedded in kubeclarity-cli. Ensure you are using the correct binary for your OS/arch. The environment variable value must be lowercase: ANALYZER_LIST="syft".' },
            { title: 'scan command finds no vulnerabilities', solution: 'Ensure the SBOM was generated successfully: cat myimage.sbom.json | jq .components | length. An empty SBOM produces no vulnerability findings.' },
        ],
    },

    {
        name: 'docker-sbom',
        slug: 'docker-sbom',
        iconSlug: 'docker',
        type: 'cli',
        formats: ['CycloneDX', 'SPDX'],
        tagline: 'Docker built-in SBOM generation using the docker sbom command',
        description: 'Generate SBOMs from Docker container images using the docker sbom command and upload to Vulnesis for supply chain tracking.',
        keywords: 'Docker, SBOM, CycloneDX, SPDX, container image, Vulnesis',
        docsUrl: 'https://docs.docker.com/engine/sbom/',
        installMethod: 'binary',
        installCommand: `# docker sbom is available in Docker Engine 20.10+
docker --version
# Docker SBOM uses Syft under the hood`,
        installNotes: 'The <code>docker sbom</code> command is available in Docker Engine 20.10+ as a plugin powered by Anchore Syft. It generates SBOMs from local or remote container images in SPDX, CycloneDX, or Syft JSON format. For advanced SBOM generation, use Syft directly for more format options.',
        scanCommand: `# Generate CycloneDX SBOM from a container image
docker sbom myimage:latest --format cyclonedx-json > docker-sbom.cdx.json

# Or SPDX format
docker sbom myimage:latest --format spdx-json > docker-sbom.spdx.json`,
        scanExplainer: '<code>docker sbom</code> inspects the container image layers and generates a CycloneDX or SPDX SBOM listing all detected packages. It supports the same image sources as docker pull (local images, Docker Hub, private registries).',
        scanLanguage: 'bash',
        overview: "The <code>docker sbom</code> command is Docker\'s built-in SBOM generation capability, powered by Anchore Syft under the hood. It provides a convenient way to generate SBOMs from container images without installing additional tools. For more control over SBOM generation (format options, custom cataloguers), use Syft directly.",
        whatItDoes: '<code>docker sbom</code> scans container image layers to identify OS packages, language ecosystem packages (npm, pip, Maven, etc.), and other software components. The SBOM includes component names, versions, package URLs (purls), and checksums. Output can be in CycloneDX JSON, SPDX JSON, or Syft native JSON format.',
        prerequisites: [
            'Docker Engine 20.10+',
            'Docker running locally or connection to a Docker daemon',
        ],
        advancedCommands: [
            { title: 'Syft JSON output', code: 'docker sbom myimage:latest --format syft-json > sbom.syft.json' },
            { title: 'Scan remote image', code: 'docker sbom docker.io/library/ubuntu:22.04 --format cyclonedx-json > ubuntu-sbom.cdx.json' },
        ],
        ciSnippet: `- name: Generate SBOM
  run: docker sbom myapp:\${{ github.sha }} --format cyclonedx-json > docker-sbom.cdx.json

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: docker-sbom
    path: docker-sbom.cdx.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'docker sbom not found', solution: 'The docker sbom command requires Docker Engine 20.10+ and the sbom plugin. Install Docker Desktop or update Docker Engine. Alternatively, install Syft directly: curl -sSfL https://get.anchore.io/syft | sh -s -- -b /usr/local/bin.' },
        ],
    },

    {
        name: 'Docker Scout',
        slug: 'docker-scout',
        iconSlug: 'docker',
        type: 'cli',
        formats: ['SARIF', 'CycloneDX', 'SPDX'],
        tagline: "Docker\'s built-in image vulnerability scanning with SARIF and SBOM output",
        description: 'Integrate Docker Scout with Vulnesis. Scan container images for CVEs using Docker Scout and export SARIF findings or CycloneDX SBOMs for upload to Vulnesis.',
        keywords: 'Docker Scout, container scanning, SARIF, CycloneDX, SPDX, vulnerability, Vulnesis',
        docsUrl: 'https://docs.docker.com/scout/',
        installMethod: 'binary',
        installCommand: `# Docker Scout is included in Docker Desktop and Docker Engine 24.0+
docker scout version

# Or install the CLI plugin
curl -fsSL https://raw.githubusercontent.com/docker/scout-cli/main/install.sh | sh`,
        installNotes: 'Docker Scout CLI is available as part of Docker Desktop or as a standalone plugin. It provides vulnerability scanning, SBOM generation, and base image recommendations. Authentication uses your Docker Hub account or Docker Scout subscription.',
        scanCommand: `# Scan for CVEs with SARIF output
docker scout cves myimage:latest --format sarif --output docker-scout.sarif

# Generate CycloneDX SBOM
docker scout sbom myimage:latest --format cyclonedx --output docker-scout.cdx.json`,
        scanExplainer: '<code>docker scout cves</code> analyses the container image for known CVEs. <code>--format sarif</code> produces SARIF v2.1.0 output. <code>docker scout sbom</code> generates a CycloneDX or SPDX SBOM. Both commands work with local and remote container images.',
        scanLanguage: 'bash',
        overview: "Docker Scout is Docker\'s integrated vulnerability scanning and software supply chain security service. It provides CVE scanning for container images, base image recommendations (showing which base image upgrade fixes the most vulnerabilities), SBOM generation in CycloneDX and SPDX formats, and policy compliance checking. Docker Scout integrates natively with Docker Hub and the Docker CLI.",
        whatItDoes: 'Docker Scout analyses container image layers for OS packages and language dependencies, then correlates them against multiple vulnerability databases including VEX (Vulnerability Exploitability eXchange) data. SARIF output enables GitHub Code Scanning integration. The <code>docker scout compare</code> command shows the vulnerability delta between image versions.',
        prerequisites: [
            'Docker Engine 24.0+ or Docker Desktop',
            'Docker Hub account (for Scout subscription features)',
        ],
        advancedCommands: [
            { title: 'Compare two image versions', code: 'docker scout compare myimage:new myimage:old' },
            { title: 'SPDX SBOM output', code: 'docker scout sbom myimage:latest --format spdx-json --output docker-scout.spdx.json' },
            { title: 'Filter by severity', code: 'docker scout cves myimage:latest --format sarif --only-severity critical,high --output docker-scout.sarif' },
        ],
        ciSnippet: `- name: Build image
  run: docker build -t myapp:\${{ github.sha }} .

- name: Scan with Docker Scout
  run: |
    docker scout cves myapp:\${{ github.sha }} \
      --format sarif --output docker-scout.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: docker-scout
    path: docker-scout.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'docker scout: command not found', solution: 'Install the Docker Scout CLI plugin: curl -fsSL https://raw.githubusercontent.com/docker/scout-cli/main/install.sh | sh. Docker Desktop users have Scout pre-installed.' },
            { title: 'Authentication required for Scout', solution: 'Run docker login to authenticate with Docker Hub. Some Scout features (policy checking, team features) require a Docker Scout subscription.' },
        ],
    },

    {
        name: 'Clair',
        slug: 'clair',
        iconSlug: 'clair',
        type: 'cli',
        language: 'Go',
        formats: ['JSON', 'XML'],
        tagline: "Quay\'s open-source container vulnerability scanner for OCI and Docker images",
        description: 'Integrate Clair with Vulnesis. Deploy Clair v4 to scan container images for OS package CVEs. Export findings as JSON via clairctl and upload to Vulnesis.',
        keywords: 'Clair, container security, CVE, Docker, OCI, Quay, clairctl, Vulnesis',
        docsUrl: 'https://quay.github.io/clair/',
        repoUrl: 'https://github.com/quay/clair',
        installMethod: 'docker',
        installCommand: `# Deploy Clair v4 with PostgreSQL backend
wget https://raw.githubusercontent.com/quay/clair/main/docker-compose.yaml
docker compose up -d

# clairctl is bundled in the clair Docker image
docker run --rm quay.io/projectquay/clair:4.7.0 clairctl --help`,
        installNotes: 'Clair v4 requires a PostgreSQL database and is deployed via Docker Compose. The <code>clairctl</code> tool is bundled in the Clair Docker image. A standalone mode is available for single-binary deployments. The Clair HTTP API accepts OCI manifests and returns vulnerability reports.',
        scanCommand: `# Using clairctl with a running Clair instance
docker run --rm quay.io/projectquay/clair:4.7.0 clairctl \
  report \
  --host http://localhost:6060 \
  --out json \
  alpine:latest > clair-report.json`,
        scanExplainer: 'Clair analyses container images layer by layer against its vulnerability database (sourced from NVD, Red Hat, Ubuntu, Debian, Alpine). The <code>clairctl report</code> command submits the image manifest to the Clair API and retrieves the JSON vulnerability report.',
        scanLanguage: 'bash',
        overview: 'Clair (from Red Hat/Quay) is an open-source container vulnerability analysis service. It performs static analysis of container image layers, comparing installed packages against its continuously updated vulnerability database. Clair v4 is a complete rewrite with improved performance, an HTTP API, and a standalone mode for CI/CD use.',
        whatItDoes: 'Clair identifies CVEs in OS packages (Alpine apk, Debian dpkg, Red Hat rpm, Ubuntu dpkg) installed in container image layers. It supports OCI and Docker image formats. The clairctl tool provides a CLI interface for generating manifests and requesting vulnerability reports.',
        prerequisites: [
            'Docker and Docker Compose installed',
            'PostgreSQL (managed by Docker Compose)',
        ],
        advancedCommands: [
            { title: 'Standalone mode (no external DB)', code: `curl -sL https://github.com/quay/clair/releases/latest/download/clair_linux_amd64 -o clair
chmod +x clair
./clair -conf config.yaml -mode combo &` },
            { title: 'XML format output', code: `docker run --rm quay.io/projectquay/clair:4.7.0 clairctl report --host http://localhost:6060 --out xml myimage:latest > clair-report.xml` },
        ],
        ciSnippet: `- name: Start Clair
  run: |
    wget -q https://raw.githubusercontent.com/quay/clair/main/docker-compose.yaml
    docker compose up -d
    sleep 30

- name: Scan with clairctl
  run: |
    docker run --rm --network host quay.io/projectquay/clair:4.7.0 clairctl \
      report --host http://localhost:6060 --out json \
      myapp:\${{ github.sha }} > clair-report.json

- name: Upload report
  run: vulnesis upload --file clair-report.json`,
        troubleshooting: [
            { title: 'clairctl report returns "not found" for image', solution: 'Clair must be able to pull the image manifest. Ensure the image is pushed to a registry accessible from the Clair container.' },
            { title: 'Clair startup is very slow', solution: 'On first start, Clair downloads vulnerability databases (5–15 minutes). Persist the PostgreSQL data volume between CI runs to avoid re-downloading.' },
        ],
    },
    {
        name: 'Dockle',
        slug: 'dockle',
        iconSlug: 'docker',
        type: 'cli',
        formats: ['SARIF'],
        tagline: 'Container image linter for CIS Docker benchmarks',
        description: 'Integrate Dockle with Vulnesis. Lint container images against CIS Docker benchmarks (11 checkpoints) and Dockle-specific security checks.',
        keywords: 'Dockle, container, Docker, CIS, SARIF, security, Vulnesis',
        docsUrl: 'https://github.com/goodwithtech/dockle',
        repoUrl: 'https://github.com/goodwithtech/dockle',
        installMethod: 'go',
        installCommand: 'go install github.com/goodwithtech/dockle/cmd/dockle@latest',
        scanCommand: 'dockle --format sarif --output dockle.sarif myimage:latest',
        scanLanguage: 'bash',
        overview: 'Dockle is a container image linter that checks for <strong>CIS Docker Benchmark</strong> compliance and additional best practices. Unlike vulnerability scanners (Trivy, Grype) that look for CVEs in installed packages, Dockle checks how the image was <strong>built</strong>. Dockerfile best practices, user permissions, secret leakage, and image configuration. Think of it as a linter for your Docker images, not a vulnerability scanner.',
        whatItDoes: 'Dockle inspects the container image metadata and filesystem layers against 11 CIS Docker benchmarks (CIS-DI-0001 through CIS-DI-0011) plus Dockle-specific checks (DKL-DI-* and DKL-LI-*). Common findings include: container running as root, HEALTHCHECK not set, sensitive files in the image (private keys, .env files), and using latest tag. Each check has a severity level (FATAL, WARN, INFO, SKIP).',
        advancedCommands: [
            { title: 'JSON output', code: 'dockle -f json -o dockle.json myimage:latest' },
            { title: 'Set exit code on findings', code: 'dockle --exit-code 1 --exit-level warn --format sarif --output dockle.sarif myimage:latest' },
            { title: 'Ignore specific checkpoints', code: '# Create .dockleignore file:\n# CIS-DI-0001\n# DKL-DI-0006\ndockle --format sarif --output dockle.sarif myimage:latest' },
            { title: 'Scan with Docker', code: 'docker run --rm -v /var/run/docker.sock:/var/run/docker.sock goodwithtech/dockle:latest -f sarif myimage:latest' },
        ],
        ciSnippet: `- name: Install Dockle
  run: |
    VERSION=$(curl -s https://api.github.com/repos/goodwithtech/dockle/releases/latest | grep '"tag_name"' | sed -E 's/.*"v([^"]+)".*/\\1/')
    curl -L "https://github.com/goodwithtech/dockle/releases/download/v\${VERSION}/dockle_\${VERSION}_Linux-64bit.tar.gz" | tar xz
    sudo mv dockle /usr/local/bin/
- name: Run Dockle
  run: dockle --format sarif --output dockle.sarif myimage:latest
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: dockle
    path: dockle.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Cannot connect to Docker daemon', solution: 'Dockle needs access to the Docker daemon to pull/inspect images. Mount the Docker socket when using Docker-in-Docker.' },
            { title: 'Suppress specific checks', solution: 'Create a .dockleignore file listing checkpoint IDs (CIS-DI-0001, DKL-DI-0006, etc.) to suppress.' },
        ],
    },

    {
        name: 'Aqua Security',
        slug: 'aqua-security',
        iconSlug: 'aquasecurity',
        type: 'saas',
        formats: ['SARIF', 'JSON', 'CycloneDX'],
        tagline: 'Full-stack cloud native security platform: use Trivy OSS for CLI scanning',
        description: "Integrate Aqua Security with Vulnesis. Use Trivy (Aqua's open-source scanner) or the Aqua Platform to scan containers, IaC, and code. Export SARIF or JSON findings for upload to Vulnesis.",
        keywords: 'Aqua Security, Trivy, container security, SARIF, cloud native, CycloneDX, Vulnesis',
        docsUrl: 'https://docs.aquasec.com/',
        overview: 'Aqua Security is the leading cloud native security platform. Its open-source <strong>Trivy</strong> scanner is the most widely-used container and IaC scanner, embedded in hundreds of CI/CD pipelines. The commercial Aqua Platform extends Trivy with runtime protection, CSPM, KSPM, and supply chain security. Use Trivy for CLI scanning: it produces SARIF, JSON, and CycloneDX output natively.',
        whatItDoes: 'The Aqua Platform scans container images, Kubernetes clusters, IaC templates, and application code for vulnerabilities, misconfigurations, exposed secrets, and licence compliance violations. Trivy (the OSS component) covers container vulnerability scanning, IaC misconfiguration scanning, SBOM generation, and secrets detection in a single binary.',
        saasExportSteps: [
            'For Trivy (free OSS): install and run trivy image or trivy config (see scan command below).',
            'For the Aqua Platform: navigate to Images or Vulnerabilities in the console.',
            'Export findings using the Export button.',
            'For API access: use the Aqua REST API with your API credentials.',
            'Upload the SARIF or JSON file to Vulnesis.',
        ],
        saasExportCommand: `# Use Trivy (Aqua\'s OSS scanner) for SARIF output
# Install Trivy
curl -sfL https://raw.githubusercontent.com/aquasecurity/trivy/main/contrib/install.sh | sudo sh -s -- -b /usr/local/bin

# Scan container image with SARIF output
trivy image --format sarif --output trivy.sarif myimage:latest

# Scan IaC directory
trivy config --format sarif --output trivy-iac.sarif ./terraform/

# Scan with JSON output (more detail)
trivy image --format json --output trivy.json myimage:latest

vulnesis upload --file trivy.sarif`,
        ciSnippet: `- name: Build image
  run: docker build -t myapp:\${{ github.sha }} .

- name: Trivy container scan
  uses: aquasecurity/trivy-action@0.33.1
  with:
    image-ref: myapp:\${{ github.sha }}
    format: sarif
    output: trivy.sarif
    severity: CRITICAL,HIGH

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: aqua-security
    path: trivy.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Trivy DB download times out in CI', solution: 'Cache the Trivy vulnerability database between runs using cache-dir: ~/.cache/trivy in the trivy-action, or pre-download with trivy image --download-db-only.' },
            { title: 'Too many false positives', solution: 'Use --ignore-unfixed to suppress CVEs without an available fix, and --severity HIGH,CRITICAL to focus on actionable findings.' },
        ],
    },

    {
        name: 'Sysdig',
        slug: 'sysdig',
        iconSlug: 'sysdig',
        type: 'saas',
        formats: ['SARIF', 'JSON'],
        tagline: 'Container and cloud security platform with runtime threat detection',
        description: 'Integrate Sysdig Secure with Vulnesis. Use the sysdig-cli-scanner to scan container images for CVEs. Export SARIF findings and upload to Vulnesis.',
        keywords: 'Sysdig, container security, SARIF, CVE scanner, Kubernetes, runtime, Vulnesis',
        docsUrl: 'https://docs.sysdig.com/en/sysdig-secure/',
        saasExportSteps: [
            'Configure your Sysdig Secure API token as a repository secret.',
            'Use the sysdiglabs/scan-action GitHub Action to scan container images.',
            'The action generates a SARIF report at ${{ github.workspace }}/sarif.json.',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Download sysdig-cli-scanner
curl -LO "https://download.sysdig.com/scanning/bin/sysdig-cli-scanner/\$(curl -L -s https://download.sysdig.com/scanning/sysdig-cli-scanner/latest_version.txt)/linux/amd64/sysdig-cli-scanner"
chmod +x sysdig-cli-scanner

# Scan a container image
SECURE_API_TOKEN=\${SYSDIG_SECURE_TOKEN} \
./sysdig-cli-scanner --apiurl https://us2.app.sysdig.com \
  docker://myimage:latest`,
        ciSnippet: `- name: Scan with Sysdig
  id: scan
  uses: sysdiglabs/scan-action@v6
  with:
    image-tag: myapp:\${{ github.sha }}
    sysdig-secure-token: \${{ secrets.SYSDIG_SECURE_TOKEN }}
    severity-at-least: high
    stop-on-failed-policy-eval: false

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: sysdig
    path: \${{ github.workspace }}/sarif.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Scan fails with "Required if not in Standalone mode"', solution: 'Provide sysdig-secure-token in the action inputs, or enable standalone mode by removing the token and specifying standalone: true.' },
            { title: 'SARIF file not generated', solution: 'Use if: success() || failure() (not if: always()) to ensure the upload step runs even when the scan fails due to policy violations.' },
        ],
    },

    {
        name: 'Falco Security',
        slug: 'falco-security',
        iconSlug: 'falco',
        type: 'cli',
        language: 'C++',
        formats: ['JSON'],
        tagline: 'Cloud native runtime security monitoring for containers and Kubernetes using eBPF/syscalls',
        description: 'Integrate Falco with Vulnesis. Deploy Falco as a runtime security monitor in Docker or Kubernetes to detect anomalous syscalls and policy violations. Export JSON alerts for upload to Vulnesis.',
        keywords: 'Falco, runtime security, Kubernetes, eBPF, syscall, anomaly detection, JSON, Vulnesis',
        docsUrl: 'https://falco.org/docs/',
        repoUrl: 'https://github.com/falcosecurity/falco',
        installMethod: 'docker',
        installCommand: `# Docker (privileged)
docker run --rm -it --privileged \
  -v /var/run/docker.sock:/host/var/run/docker.sock \
  -v /dev:/host/dev -v /proc:/host/proc:ro \
  falcosecurity/falco:latest

# Kubernetes via Helm (recommended)
helm repo add falcosecurity https://falcosecurity.github.io/charts
helm install falco falcosecurity/falco \
  --namespace falco --create-namespace \
  --set falco.json_output=true`,
        installNotes: 'Falco requires privileged access to the host kernel. For production, Kubernetes Helm deployment is recommended. Falco runs as a DaemonSet ensuring every node is monitored. On cloud VMs, use the eBPF driver: <code>--set driver.kind=ebpf</code>.',
        scanCommand: `# Enable JSON output
falco --option "json_output=true" 2>&1 | tee falco-alerts.json`,
        scanExplainer: 'Falco monitors system calls and kernel events in real time using eBPF or a kernel module. It matches events against a rule set defining suspicious behaviour. JSON output captures each alert as a structured event. Pipe to a file or forward to a SIEM/log aggregator.',
        scanLanguage: 'bash',
        overview: 'Falco is a CNCF graduated project that provides real-time runtime security for Linux hosts, Docker containers, and Kubernetes clusters. Unlike static scanners, Falco monitors running workloads, detecting intrusion attempts, privilege escalation, suspicious process execution, and unexpected network connections as they happen.',
        whatItDoes: 'Falco detects: shell spawned inside containers, unexpected process execution, sensitive file reads (e.g., /etc/shadow), privilege escalations, container escapes, network connections to unexpected endpoints, and Kubernetes API server misuse. Rules are written in a YAML-based DSL and can be customised or extended.',
        prerequisites: [
            'Linux kernel 4.14+ (5.8+ recommended for eBPF)',
            'Root/privileged access to the host',
            'Docker or Helm for Kubernetes',
        ],
        outputExplainer: 'Each Falco JSON alert contains: output (human-readable message), priority, rule (rule name that fired), time (ISO 8601 timestamp), and output_fields (process, container, network details). Collect into a JSONL file and upload to Vulnesis.',
        ciSnippet: `- name: Start Falco
  run: |
    docker run -d --name falco --privileged \
      -v /var/run/docker.sock:/host/var/run/docker.sock \
      -v /dev:/host/dev -v /proc:/host/proc:ro \
      falcosecurity/falco:latest \
      falco --option "json_output=true" 2>/tmp/falco-alerts.json

- name: Run integration tests
  run: ./run_tests.sh

- name: Collect Falco alerts
  run: docker exec falco cat /tmp/falco-alerts.json > falco-alerts.json || true

- name: Upload to Vulnesis
  run: vulnesis upload --file falco-alerts.json`,
        troubleshooting: [
            { title: 'Falco fails to load kernel module', solution: 'On cloud VMs, kernel headers may not be installed. Use the eBPF probe: --set driver.kind=ebpf in Helm, or -e FALCO_DRIVER=ebpf for Docker. The modern eBPF driver requires kernel 5.8+.' },
            { title: 'No alerts generated', solution: 'Falco only fires on rule matches. Test with: docker exec -it container bash (should trigger the "Terminal shell in container" rule).' },
        ],
    },

    {
        name: 'Tern',
        slug: 'tern',
        iconSlug: 'docker',
        type: 'cli',
        language: 'Python',
        formats: ['CycloneDX', 'SPDX', 'JSON'],
        tagline: 'Container image SBOM generator focused on licence and package origin transparency',
        description: 'Integrate Tern with Vulnesis. Generate CycloneDX or SPDX SBOMs from container images with Tern and upload to Vulnesis for supply chain security analysis.',
        keywords: 'Tern, container, SBOM, CycloneDX, SPDX, licence, Vulnesis',
        docsUrl: 'https://github.com/tern-tools/tern',
        repoUrl: 'https://github.com/tern-tools/tern',
        installMethod: 'uv',
        installCommand: `# Recommended - run without global install
uv run --with tern tern --version

# Or install globally
pip install tern`,
        installNotes: 'Tern is a Python tool for generating SBOMs from container images, specialising in licence and package origin analysis. It requires Docker or Podman to access container image layers. For some analysis features, overlay filesystem support may be required. Note: Tern is less actively maintained than Syft or Trivy. Consider those for production use.',
        scanCommand: `uv run --with tern tern report -f cyclonedxjson -i myimage:latest`,
        scanExplainer: '<code>-f cyclonedxjson</code> selects CycloneDX JSON output format. <code>-i myimage:latest</code> specifies the image to analyse. Tern inspects the image layers and their package managers to build a complete component inventory with licence information.',
        scanLanguage: 'bash',
        overview: "Tern is an open-source container image SBOM generator focused on licence and package origin transparency. It was originally developed by VMware to address container image supply chain questions: what packages are in an image, what licences do they carry, and where did they come from? Tern supports CycloneDX, SPDX, and Tern\'s own JSON and HTML formats.",
        whatItDoes: 'Tern inspects container image layers, identifies installed packages (using the native package manager database in each layer), and collects licence information from package metadata. It builds a component inventory with package names, versions, licences, and optionally the commands that installed each package (for understanding image build provenance).',
        prerequisites: [
            'Python 3.9+',
            'Docker or Podman (for container image access)',
            'uv or pip for installation',
        ],
        advancedCommands: [
            { title: 'SPDX JSON output', code: 'uv run --with tern tern report -f spdxjson -i myimage:latest' },
            { title: 'Analyse a Docker image tarball', code: 'uv run --with tern tern report -f cyclonedxjson -i path/to/image.tar' },
        ],
        ciSnippet: `- name: Generate SBOM with Tern
  run: uv run --with tern tern report -f cyclonedxjson -i myapp:\${{ github.sha }} > tern-sbom.cdx.json

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: tern
    path: tern-sbom.cdx.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Docker not accessible', solution: 'Tern requires Docker or Podman to access container image layers. Ensure Docker is running and the current user has permission to access the Docker socket.' },
            { title: 'Missing packages in SBOM', solution: 'Tern analyses the native package manager database in each image layer. Images built without a package manager (e.g., FROM scratch) or with unusual package managers may have incomplete results.' },
        ],
    },
    {
        name: 'Kubescape',
        slug: 'kubescape',
        iconSlug: 'kubernetes',
        type: 'cli',
        formats: ['SARIF'],
        tagline: 'Kubernetes security posture scanner with NSA/MITRE frameworks',
        description: 'Integrate Kubescape with Vulnesis. Scan Kubernetes clusters, manifests, and Helm charts against NSA, MITRE ATT&CK, and CIS frameworks.',
        keywords: 'Kubescape, Kubernetes, SARIF, NSA, MITRE, CIS, Vulnesis',
        docsUrl: 'https://kubescape.io/docs/',
        repoUrl: 'https://github.com/kubescape/kubescape',
        installMethod: 'binary',
        installCommand: 'curl -s https://raw.githubusercontent.com/kubescape/kubescape/master/install.sh | bash',
        scanCommand: 'kubescape scan --format sarif --output kubescape.sarif',
        scanLanguage: 'bash',
        overview: 'Kubescape is a Kubernetes security platform that scans clusters, manifests, and Helm charts against industry-standard frameworks: <strong>NSA-CISA</strong> (Kubernetes hardening guidance), <strong>MITRE ATT&CK for Containers</strong>, and <strong>CIS Kubernetes Benchmark</strong>. It identifies misconfigurations, RBAC issues, excessive permissions, and vulnerable images. Kubescape runs as a CLI for local scanning, as an in-cluster operator for continuous monitoring, or in CI/CD for shift-left security.',
        whatItDoes: 'Kubescape evaluates each Kubernetes resource against control definitions from the selected framework. A control is a specific security requirement (e.g., "Containers should not run as root", "Network policies should be defined for each namespace", "CPU and memory limits should be set"). Each failed control is reported with the resource name, namespace, the specific misconfiguration, and remediation guidance. Results are scored to produce an overall risk percentage.',
        advancedCommands: [
            { title: 'Scan local manifest files', code: 'kubescape scan . --format sarif --output kubescape.sarif' },
            { title: 'Scan with NSA framework', code: 'kubescape scan framework nsa --format sarif --output kubescape.sarif' },
            { title: 'Scan with MITRE ATT&CK framework', code: 'kubescape scan framework mitre --format sarif --output kubescape.sarif' },
            { title: 'Set fail threshold', code: 'kubescape scan --format sarif --output kubescape.sarif --fail-threshold 50' },
            { title: 'Verbose per-resource info', code: 'kubescape scan --format sarif --output kubescape.sarif --verbose' },
        ],
        ciSnippet: `- name: Install Kubescape
  run: curl -s https://raw.githubusercontent.com/kubescape/kubescape/master/install.sh | bash
- name: Run Kubescape
  run: kubescape scan --format sarif --format-version v2 --output kubescape.sarif
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: kubescape
    path: kubescape.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'SARIF only for local files', solution: 'SARIF output is supported for local file/git repo scans, not running cluster scans. Use JSON for cluster scanning.' },
            { title: 'Use --format-version v2', solution: 'Add --format-version v2 for maximum compatibility with SARIF consumers.' },
        ],
    },

    // ── Cloud Security & CSPM ──────────────────────────────────────────


    {
        name: 'Orca Security',
        slug: 'orca',
        iconSlug: 'orca',
        type: 'saas',
        formats: ['SARIF', 'JSON'],
        tagline: 'Agentless cloud security platform with SideScanning technology and shift-left IaC scanning',
        description: "Integrate Orca Security with Vulnesis. Use Orca\'s shift-left GitHub Actions to scan IaC, containers, and code. Export SARIF findings for upload to Vulnesis.",
        keywords: 'Orca Security, CNAPP, agentless, cloud security, IaC scanning, SARIF, Vulnesis',
        docsUrl: 'https://docs.orcasecurity.io/',
        overview: 'Orca Security is an agentless cloud security platform that reads workload data directly from cloud APIs and storage snapshots, no agents required. Its shift-left scanning extends security to IaC, container images, and source code in CI/CD pipelines via GitHub Actions.',
        whatItDoes: 'Orca scans cloud environments for vulnerabilities, misconfigurations, identity risks, and data exposure across AWS, Azure, and GCP. Shift-left GitHub Actions provide IaC scanning, container image scanning, and secrets detection with SARIF output.',
        saasExportSteps: [
            'Set up the Orca Security GitHub Action for IaC, container, or SCA scanning.',
            'Configure your Orca API token as a repository secret.',
            'Set format: sarif and output: results/ in the action.',
            'Upload SARIF to GitHub Code Scanning and to Vulnesis.',
        ],
        saasExportCommand: `# Orca IaC scan via GitHub Action
# Required: api_token, project_key, path`,
        ciSnippet: `- name: Orca IaC scan
  id: orca
  uses: orcasecurity/shiftleft-iac-action@v1
  with:
    api_token: \${{ secrets.ORCA_SECURITY_API_TOKEN }}
    project_key: \${{ vars.ORCA_PROJECT_KEY }}
    path: "terraform,k8s"
    format: sarif
    output: results/

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: orca
    path: results/iac.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'API token authentication fails', solution: 'Generate a new API token from the Orca platform under Settings → API Tokens. The token requires the "Scanner" role scope.' },
            { title: 'Project key not found', solution: 'Create a project in the Orca console first, then copy the project key from project settings.' },
        ],
    },

    {
        name: 'Lacework',
        slug: 'lacework',
        iconSlug: 'lacework',
        type: 'saas',
        formats: ['JSON'],
        tagline: 'AI-powered cloud security platform with container and workload protection',
        description: 'Integrate Lacework with Vulnesis. Use the Lacework CLI to trigger container vulnerability assessments and export JSON findings for upload to Vulnesis.',
        keywords: 'Lacework, cloud security, container vulnerability, CLI, JSON, CNAPP, Vulnesis',
        docsUrl: 'https://docs.lacework.net/',
        saasExportSteps: [
            'Install the Lacework CLI: curl https://raw.githubusercontent.com/lacework/go-sdk/main/cli/install.sh | bash',
            'Configure: lacework configure',
            'Scan a container image: lacework vulnerability container scan index.docker.io myimage latest --json > lacework-findings.json',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Install Lacework CLI
curl https://raw.githubusercontent.com/lacework/go-sdk/main/cli/install.sh | bash

# Configure authentication
lacework configure

# Scan a container image
lacework vulnerability container scan \
  index.docker.io myapp latest \
  --json > lacework-findings.json

vulnesis upload --file lacework-findings.json`,
        ciSnippet: `- name: Install Lacework CLI
  run: curl https://raw.githubusercontent.com/lacework/go-sdk/main/cli/install.sh | bash

- name: Configure Lacework
  run: |
    lacework configure set \
      --account \${{ secrets.LACEWORK_ACCOUNT }} \
      --api_key \${{ secrets.LACEWORK_API_KEY }} \
      --api_secret \${{ secrets.LACEWORK_API_SECRET }}

- name: Scan container image
  run: |
    lacework vulnerability container scan \
      index.docker.io \${{ github.repository }} \${{ github.sha }} \
      --json > lacework-findings.json

- name: Upload to Vulnesis
  run: vulnesis upload --file lacework-findings.json`,
        troubleshooting: [
            { title: 'Authentication error: invalid API key', solution: 'Generate new API credentials from the Lacework console under Settings → API Keys. The account name is the subdomain of your Lacework URL.' },
            { title: 'Image not found in registry', solution: 'The image must be pushed to a registry that Lacework has integrated. Verify the registry integration in Settings → Integrations → Container Registries.' },
        ],
    },

    {
        name: 'Microsoft Defender for Cloud',
        slug: 'defender-cloud',
        iconSlug: 'microsoft',
        type: 'saas',
        formats: ['SARIF', 'JSON'],
        tagline: 'Azure cloud workload protection and CSPM with continuous export to SIEM and vulnerability platforms',
        description: 'Integrate Microsoft Defender for Cloud with Vulnesis. Export security alerts and recommendations from your Azure, AWS, and GCP workloads using the Azure CLI or Microsoft Graph Security API.',
        keywords: 'Microsoft Defender for Cloud, Azure, cloud security, CSPM, workload protection, Vulnesis',
        docsUrl: 'https://learn.microsoft.com/en-us/azure/defender-for-cloud/',
        overview: 'Microsoft Defender for Cloud provides Cloud Security Posture Management (CSPM) and Cloud Workload Protection (CWP) across Azure, AWS, and GCP. It continuously assesses resources against security benchmarks, generates prioritised recommendations, and detects active threats. Findings can be exported via continuous export to Event Hubs/Log Analytics or the Microsoft Graph Security API.',
        whatItDoes: 'Defender for Cloud monitors VMs, containers, databases, storage, App Service, Key Vault, and network resources for misconfigurations, vulnerabilities, and active threats. The CSPM component generates recommendations mapped to Microsoft Security Benchmark, CIS, PCI-DSS, NIST, and ISO 27001. Export findings as JSON via the Azure CLI.',
        prerequisites: [
            'Azure subscription with Defender for Cloud enabled',
            'Azure CLI configured with appropriate permissions',
        ],
        saasExportSteps: [
            'Enable Defender for Cloud in your Azure subscription.',
            'Navigate to Defender for Cloud → Environment settings → Continuous export (for streaming).',
            'Or use Azure CLI to export alerts: az security alert list --output json',
            'Convert to Vulnesis format and upload.',
        ],
        saasExportCommand: `# Export Defender for Cloud alerts via Azure CLI
az login
az security alert list \
  --resource-group myRG \
  --output json > defender-alerts.json

# Export via Microsoft Graph Security API
curl -H "Authorization: Bearer \${TOKEN}" \
  "https://graph.microsoft.com/v1.0/security/alerts_v2" \
  -o defender-alerts.json

vulnesis upload --file defender-alerts.json`,
        troubleshooting: [
            { title: 'Continuous export not receiving data', solution: 'Continuous export requires Defender for Cloud Standard tier for alerts. Verify the export configuration in Environment settings → Continuous export.' },
        ],
    },

    {
        name: 'Microsoft Defender for DevOps',
        slug: 'defender-devops',
        iconSlug: 'microsoft',
        type: 'saas',
        formats: ['SARIF'],
        tagline: "Microsoft\'s unified DevOps security platform, code, secrets, dependencies, and IaC from a single console",
        description: 'Integrate Microsoft Defender for DevOps with Vulnesis. Connect GitHub or Azure DevOps repositories to receive code scanning, secret detection, dependency, and IaC vulnerability findings as SARIF.',
        keywords: 'Microsoft Defender, DevOps, GitHub, Azure DevOps, SARIF, code scanning, IaC, Vulnesis',
        docsUrl: 'https://learn.microsoft.com/en-us/azure/defender-for-cloud/defender-for-devops-introduction',
        overview: 'Microsoft Defender for DevOps is part of Microsoft Defender for Cloud and provides unified security visibility across GitHub, Azure DevOps, and GitLab repositories. It surfaces findings from SAST, secret detection, dependency scanning, and IaC misconfiguration scanning, all via the Microsoft Security DevOps (MSDO) GitHub Action.',
        whatItDoes: 'Defender for DevOps connects to your source control platforms and runs MSDO scans on every push or pull request. Scans cover static analysis (CodeQL, Bandit), secret detection (CredScan), dependency analysis (Dependabot), and IaC validation (Checkov, Terrascan). All findings appear in a unified Defender for Cloud dashboard with SARIF export.',
        saasExportSteps: [
            'Connect your GitHub organisation in Azure Portal → Defender for Cloud → DevOps Security.',
            'Install the Microsoft Security DevOps GitHub Action in your repositories.',
            'The action generates SARIF output and uploads to GitHub Code Scanning.',
            'Download the SARIF file and upload to Vulnesis.',
        ],
        saasExportCommand: `- name: Run Microsoft Security DevOps
  uses: microsoft/security-devops-action@v1
  id: msdo
  with:
    categories: 'code,secrets,dependencies,IaC'

- name: Upload to GitHub Code Scanning
  uses: github/codeql-action/upload-sarif@v3
  with:
    sarif_file: \${{ steps.msdo.outputs.sarifFile }}

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: microsoft-security-devops
    path: \${{ steps.msdo.outputs.sarifFile }}
    if-no-files-found: warn`,
        ciSnippet: `- uses: actions/checkout@v5

- name: Run MSDO
  uses: microsoft/security-devops-action@v1
  id: msdo
  with:
    categories: 'code,secrets,dependencies,IaC'

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: microsoft-security-devops
    path: \${{ steps.msdo.outputs.sarifFile }}
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'SARIF file not generated', solution: 'Add permissions: security-events: write to your workflow job. This is required for the MSDO action to upload SARIF to GitHub Code Scanning.' },
        ],
    },

    {
        name: 'Prowler',
        slug: 'prowler',
        iconSlug: 'prowler',
        type: 'cli',
        language: 'Python',
        formats: ['SARIF', 'JSON', 'CSV'],
        tagline: 'Leading open-source cloud security platform: 500+ checks for AWS, Azure, GCP, and Kubernetes',
        description: 'Integrate Prowler with Vulnesis. Run security and compliance checks across AWS, Azure, GCP, and Kubernetes using hundreds of built-in controls. Export findings in JSON-OCSF format for upload to Vulnesis.',
        keywords: 'Prowler, AWS, Azure, GCP, cloud security, compliance, CIS, OCSF, Vulnesis',
        docsUrl: 'https://docs.prowler.com/',
        repoUrl: 'https://github.com/prowler-cloud/prowler',
        installMethod: 'uv',
        installCommand: `# Recommended - run without global install
uv run --python 3.12 --with prowler prowler --version

# Install globally
pip install prowler`,
        installNotes: 'Prowler requires Python 3.10–3.12. The <code>uv run --python 3.12 --with prowler</code> approach pins the Python version. Cloud provider credentials must be configured before scanning.',
        scanCommand: `# AWS scan: JSON-OCSF output (recommended)
uv run --python 3.12 --with prowler prowler aws \
  -M json-ocsf \
  -o ./prowler-output/

# AWS scan with compliance check
uv run --python 3.12 --with prowler prowler aws \
  --compliance cis_2.0_aws \
  -M json-ocsf csv \
  -o ./prowler-output/`,
        scanExplainer: 'The first argument is the cloud provider: <code>aws</code>, <code>azure</code>, <code>gcp</code>, or <code>kubernetes</code>. <code>-M json-ocsf</code> selects JSON-OCSF output (Open Cybersecurity Schema Framework). <code>-o</code> sets the output directory. Multiple formats can be combined.',
        scanLanguage: 'bash',
        overview: 'Prowler is the world\'s most widely used open-source cloud security platform, supporting AWS, Azure, GCP, Kubernetes, and Microsoft 365. It includes 500+ security checks covering CIS benchmarks, NIST 800-53, ISO 27001, PCI DSS, SOC 2, HIPAA, GDPR, and provider-specific best practices.',
        whatItDoes: 'Prowler connects to cloud provider APIs using your configured credentials and runs each check against your live environment. Checks cover IAM, networking, storage, compute, databases, serverless, monitoring, logging, and compliance services. Each finding includes check ID, severity, affected resource ARN, region, and remediation recommendation.',
        prerequisites: [
            'Python 3.10–3.12',
            'Cloud credentials: AWS (aws configure), Azure (az login), GCP (gcloud auth application-default login)',
        ],
        sections: [
            {
                heading: 'Multi-cloud scanning',
                body: 'Prowler supports all major cloud providers with the same command structure.',
                code: `# Azure scan
uv run --python 3.12 --with prowler prowler azure --az-cli-auth -M json-ocsf -o ./output/

# GCP scan
uv run --python 3.12 --with prowler prowler gcp --credentials-file /path/to/sa-key.json -M json-ocsf -o ./output/

# Kubernetes scan
uv run --python 3.12 --with prowler prowler kubernetes -M json-ocsf -o ./output/`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'CIS benchmark scan', code: `uv run --python 3.12 --with prowler prowler aws --compliance cis_2.0_aws -M json-ocsf -o ./output/` },
            { title: 'Docker (no Python required)', code: `docker run --rm -e AWS_ACCESS_KEY_ID -e AWS_SECRET_ACCESS_KEY -v $(pwd)/output:/home/prowler/output toniblyx/prowler:latest aws -M json-ocsf -o /home/prowler/output/` },
        ],
        ciSnippet: `- name: Configure AWS credentials
  uses: aws-actions/configure-aws-credentials@v4
  with:
    role-to-assume: arn:aws:iam::ACCOUNT:role/ProwlerAudit
    aws-region: us-east-1

- name: Run Prowler
  run: |
    pip install prowler
    prowler aws -M json-ocsf -o ./prowler-output/

- name: Upload to Vulnesis
  run: vulnesis upload --file ./prowler-output/*.ocsf.json`,
        troubleshooting: [
            { title: 'Python version conflicts', solution: 'Prowler requires Python 3.10–3.12 exactly. Use uv run --python 3.12 --with prowler to pin the version.' },
            { title: 'AccessDenied on specific checks', solution: 'Prowler needs SecurityAudit + ViewOnlyAccess managed policies. Individual denied API calls produce per-check errors but don\'t stop the scan.' },
        ],
    },

    {
        name: 'ScoutSuite',
        slug: 'scoutsuite',
        iconSlug: 'scoutsuite',
        type: 'cli',
        language: 'Python',
        formats: ['JSON', 'HTML'],
        tagline: 'Multi-cloud security auditing by NCC Group: point-in-time security posture for AWS, Azure, and GCP',
        description: 'Integrate ScoutSuite with Vulnesis. Audit AWS, Azure, GCP, and other cloud environments for security misconfigurations via API enumeration. Export findings as JSON for upload to Vulnesis.',
        keywords: 'ScoutSuite, NCC Group, cloud security, AWS, Azure, GCP, JSON, Vulnesis',
        docsUrl: 'https://github.com/nccgroup/ScoutSuite',
        repoUrl: 'https://github.com/nccgroup/ScoutSuite',
        installMethod: 'uv',
        installCommand: `# Recommended - run without global install
uv run --python 3.11 --with scoutsuite scout --version

# Or install in a virtual environment
python3 -m venv scoutsuite-env && source scoutsuite-env/bin/activate && pip install scoutsuite`,
        installNotes: 'ScoutSuite requires Python 3.9–3.11 (3.12 support is experimental). Cloud provider credentials must be configured before running: AWS (<code>aws configure</code>), Azure (<code>az login</code>), GCP (<code>gcloud auth application-default login</code>).',
        scanCommand: `# AWS scan
uv run --python 3.11 --with scoutsuite scout aws \
  --report-dir ./scoutsuite-report

# Azure scan
uv run --python 3.11 --with scoutsuite scout azure --cli \
  --report-dir ./scoutsuite-report`,
        scanExplainer: 'ScoutSuite connects to cloud provider APIs using configured credentials and enumerates resources across all enabled regions. The <code>--report-dir</code> flag writes the HTML report and raw JSON data. The JSON data files contain all findings for programmatic processing.',
        scanLanguage: 'bash',
        overview: 'ScoutSuite is a multi-cloud security auditing tool from NCC Group that uses cloud provider APIs to enumerate resources and assess security configurations against provider-specific best practices. It covers IAM, network, storage, compute, databases, serverless, and container services, all via read-only API access.',
        whatItDoes: 'ScoutSuite enumerates every supported resource type and applies hundreds of security rules: S3 bucket ACLs, EC2 security groups, IAM password policies, RDS public accessibility and encryption, Lambda function permissions, EKS cluster access, Azure storage account network rules, and GCP firewall rules.',
        prerequisites: [
            'Python 3.9–3.11',
            'Cloud provider credentials (read-only)',
        ],
        sections: [
            {
                heading: 'Limiting scope to specific services',
                body: 'Use <code>--services</code> to scan only specific cloud services.',
                code: `# Scan only IAM and S3
uv run --python 3.11 --with scoutsuite scout aws \
  --services iam s3 --report-dir ./scoutsuite-report`,
                codeLanguage: 'bash',
            },
        ],
        ciSnippet: `- name: Configure AWS credentials
  uses: aws-actions/configure-aws-credentials@v4
  with:
    role-to-assume: arn:aws:iam::ACCOUNT:role/SecurityAudit
    aws-region: us-east-1

- name: Run ScoutSuite
  run: |
    pip install scoutsuite
    scout aws --report-dir ./scoutsuite-report

- name: Upload report to Vulnesis
  run: vulnesis upload --file ./scoutsuite-report/scoutsuite-results/scoutsuite_result_*.js`,
        troubleshooting: [
            { title: 'Access denied errors during scan', solution: 'Attach the AWS-managed SecurityAudit policy to the IAM role. For Azure, the built-in Reader role is sufficient. Missing permissions cause partial scans, not complete failures.' },
            { title: 'Python 3.12 compatibility errors', solution: 'ScoutSuite officially supports Python 3.9–3.11. Use uv run --python 3.11 --with scoutsuite to pin the version.' },
        ],
    },

    {
        name: 'CloudSploit',
        slug: 'cloudsploit',
        iconSlug: 'aquasecurity',
        type: 'cli',
        language: 'Node.js',
        formats: ['JSON', 'CSV', 'JUnit'],
        tagline: 'Cloud security configuration monitoring for AWS, Azure, GCP, and Oracle Cloud',
        description: 'Integrate CloudSploit with Vulnesis. Scan AWS, Azure, GCP, and OCI cloud environments for security misconfigurations and export JSON findings for upload to Vulnesis.',
        keywords: 'CloudSploit, Aqua Security, cloud security, AWS, Azure, GCP, JSON, Vulnesis',
        docsUrl: 'https://github.com/aquasecurity/cloudsploit',
        repoUrl: 'https://github.com/aquasecurity/cloudsploit',
        installMethod: 'npx',
        installCommand: `# Clone and install (required for config file)
git clone https://github.com/aquasecurity/cloudsploit.git
cd cloudsploit && npm install`,
        installNotes: 'CloudSploit requires cloning the repository because it uses a local config file (<code>config.js</code>) for cloud provider credentials. Copy <code>config_example.js</code> to <code>config.js</code> and populate it with your cloud credentials before running scans.',
        scanCommand: `# Configure credentials (copy and edit config.js)
cp config_example.js config.js
# Edit config.js with your AWS/Azure/GCP credentials

# Run AWS scan with JSON output
node index.js \
  --config config.js \
  --json=cloudsploit.json \
  --ignore-ok`,
        scanExplainer: 'CloudSploit reads credentials from <code>config.js</code>. The <code>--json</code> flag writes structured JSON. <code>--ignore-ok</code> excludes passing checks, focusing the report on findings. Use <code>--compliance=cis</code> or <code>--compliance=pci</code> to run only compliance-specific plugins.',
        scanLanguage: 'bash',
        overview: 'CloudSploit (now maintained by Aqua Security) is a cloud security configuration scanner that connects to cloud provider APIs and runs plugins checking security settings. It covers AWS, Azure, GCP, and Oracle Cloud Infrastructure with 400+ built-in plugins. Findings are classified as OK, WARN, FAIL, or UNKNOWN.',
        whatItDoes: 'CloudSploit runs each plugin against your cloud environment via API calls and classifies results. Plugins check AWS S3 public access, EC2 security groups, IAM key rotation, CloudTrail logging, RDS encryption, Azure NSGs, GCP audit logging, and much more. The <code>--exit-code</code> flag returns non-zero when findings exist, enabling CI gating.',
        prerequisites: [
            'Node.js 14+',
            'git (to clone the repository)',
            'Cloud credentials in config.js',
        ],
        advancedCommands: [
            { title: 'CIS compliance scan', code: `node index.js --config config.js --compliance=cis --json=cis-scan.json` },
            { title: 'CSV output', code: `node index.js --config config.js --csv=cloudsploit.csv --ignore-ok` },
        ],
        ciSnippet: `- name: Run CloudSploit
  run: |
    git clone https://github.com/aquasecurity/cloudsploit.git && cd cloudsploit && npm install
    echo '\${{ secrets.CLOUDSPLOIT_CONFIG }}' > config.js
    node index.js --json=../cloudsploit.json --ignore-ok

- name: Upload to Vulnesis
  run: vulnesis upload --file cloudsploit.json`,
        troubleshooting: [
            { title: 'Credentials not found error', solution: 'CloudSploit reads credentials from config.js. Ensure you have copied config_example.js to config.js and populated all required fields. For AWS, you can also set AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY environment variables.' },
        ],
    },

    {
        name: 'Steampipe',
        slug: 'steampipe',
        iconSlug: 'steampipe',
        type: 'cli',
        language: 'SQL / Rego',
        formats: ['JSON', 'CSV', 'HTML'],
        tagline: 'SQL-powered cloud infrastructure querying and compliance benchmarking for AWS, Azure, GCP, and 100+ APIs',
        description: 'Integrate Steampipe with Vulnesis. Query cloud infrastructure with SQL and run CIS, PCI-DSS, and NIST compliance benchmarks via Powerpipe. Export findings as JSON for upload to Vulnesis.',
        keywords: 'Steampipe, Powerpipe, SQL, cloud, AWS, Azure, GCP, CIS, compliance, benchmark, Vulnesis',
        docsUrl: 'https://steampipe.io/docs',
        repoUrl: 'https://github.com/turbot/steampipe',
        installMethod: 'binary',
        installCommand: `# Linux/macOS install script
sudo /bin/sh -c "$(curl -fsSL https://raw.githubusercontent.com/turbot/steampipe/main/install.sh)"

# Homebrew
brew tap turbot/tap && brew install steampipe

# Install AWS plugin
steampipe plugin install aws

# Install Powerpipe (for benchmarks)
brew install powerpipe
# or: sudo /bin/sh -c "$(curl -fsSL https://powerpipe.io/install/powerpipe.sh)"`,
        installNotes: 'Steampipe queries cloud APIs live using plugins. Install the relevant plugin for your cloud provider. Compliance benchmarks now run through <strong>Powerpipe</strong>, Steampipe\'s companion tool. Both are required for the full compliance workflow.',
        scanCommand: `# Install AWS compliance mod
powerpipe mod install github.com/turbot/steampipe-mod-aws-compliance

# Start Steampipe service
steampipe service start

# Run CIS v3.0 benchmark and export JSON
powerpipe benchmark run aws_compliance.benchmark.cis_v300 \
  --output=json \
  --export=steampipe-compliance.json`,
        scanExplainer: 'Steampipe acts as the database layer. Powerpipe handles benchmarks. <code>powerpipe benchmark run</code> executes all controls in a benchmark against the live cloud environment. The Steampipe service must be running before Powerpipe benchmarks can execute.',
        scanLanguage: 'bash',
        overview: 'Steampipe translates cloud provider APIs into SQL-queryable tables. The companion tool Powerpipe runs pre-built compliance benchmarks (CIS, PCI-DSS, HIPAA, NIST, SOC 2) against Steampipe data. The combination covers 100+ cloud services through community plugins.',
        whatItDoes: 'Steampipe + Powerpipe run benchmark controls against your cloud environment: CIS AWS Foundations v3.0, PCI DSS v4.0, NIST 800-53, HIPAA, and more. Each control queries live cloud state via SQL and compares it against benchmark requirements. Results include per-control pass/fail status, affected resource IDs, and remediation guidance.',
        prerequisites: [
            'Steampipe installed and configured',
            'Powerpipe installed',
            'Cloud credentials configured (aws configure, az login, gcloud auth)',
            'Relevant Steampipe plugin installed',
        ],
        advancedCommands: [
            { title: 'Run specific benchmark', code: `powerpipe benchmark run aws_compliance.benchmark.pci_dss_v400 --export=pci-compliance.json` },
            { title: 'Custom SQL security query', code: `steampipe query "select name, region from aws_s3_bucket where bucket_policy_is_public = true"` },
        ],
        ciSnippet: `- name: Install Steampipe and Powerpipe
  run: |
    sudo /bin/sh -c "$(curl -fsSL https://raw.githubusercontent.com/turbot/steampipe/main/install.sh)"
    sudo /bin/sh -c "$(curl -fsSL https://powerpipe.io/install/powerpipe.sh)"
    steampipe plugin install aws

- name: Run CIS AWS compliance benchmark
  run: |
    powerpipe mod install github.com/turbot/steampipe-mod-aws-compliance
    steampipe service start
    powerpipe benchmark run aws_compliance.benchmark.cis_v300 --export=steampipe-cis.json

- name: Upload to Vulnesis
  run: vulnesis upload --file steampipe-cis.json`,
        troubleshooting: [
            { title: 'Steampipe service fails to start', solution: 'Steampipe embeds a PostgreSQL server on port 9193. Check if the port is in use with lsof -i :9193. In containers, ensure --shm-size=128m.' },
            { title: 'powerpipe: command not found', solution: 'Powerpipe is a separate binary from Steampipe. Install it: brew install powerpipe or use the install script.' },
        ],
    },

    {
        name: 'CloudQuery',
        slug: 'cloudquery',
        iconSlug: 'cloudquery',
        type: 'cli',
        language: 'SQL / Cloud APIs',
        formats: ['JSON'],
        tagline: 'Open-source cloud asset inventory with SQL querying and compliance policies',
        description: 'Integrate CloudQuery with Vulnesis. Sync cloud asset data with CloudQuery, query for security findings, and upload results to Vulnesis.',
        keywords: 'CloudQuery, cloud inventory, compliance, SQL, AWS, Azure, GCP, Vulnesis',
        docsUrl: 'https://www.cloudquery.io/docs',
        repoUrl: 'https://github.com/cloudquery/cloudquery',
        installMethod: 'binary',
        installCommand: `curl -fsSL https://docs.cloudquery.io/install.sh | sh

# Verify
cloudquery --version`,
        installNotes: 'CloudQuery is a Go binary that syncs cloud provider APIs to a PostgreSQL or other database, then enables SQL querying for compliance and security analysis. Configure source (cloud provider) and destination (PostgreSQL) plugins in a config.yml.',
        scanCommand: `# Sync cloud assets
cloudquery sync config.yml

# Query for security findings (PostgreSQL example)
psql -h localhost -U cloudquery -d cloudquery \
  -c "SELECT account_id, region, arn FROM aws_ec2_security_groups WHERE ingress @> '[{"CidrIp": "0.0.0.0/0"}]'" \
  -o cloudquery-findings.csv`,
        scanExplainer: 'CloudQuery first syncs your cloud environment into a structured database, then you write SQL queries to find security issues. The sync + query pattern allows custom compliance checks tailored to your organisation\'s requirements.',
        scanLanguage: 'bash',
        overview: 'CloudQuery is an open-source ELT (Extract, Load, Transform) platform for cloud infrastructure. It extracts resource data from cloud providers (AWS, Azure, GCP, 100+ others) into databases like PostgreSQL, enabling SQL-based security and compliance analysis across your entire cloud estate.',
        whatItDoes: 'CloudQuery syncs cloud provider resources into a structured database schema. Security teams write SQL policies to detect misconfigurations: open security groups, unencrypted storage, public S3 buckets, IAM issues, and compliance violations. CloudQuery also supports pre-built policy packs for CIS benchmarks and provider-specific best practices.',
        prerequisites: [
            'CloudQuery CLI installed',
            'PostgreSQL or supported destination database',
            'Cloud provider credentials configured',
            'Source and destination plugin configuration (config.yml)',
        ],
        troubleshooting: [
            { title: 'Sync fails with authentication error', solution: 'Ensure cloud provider credentials are configured (AWS: aws configure, Azure: az login, GCP: gcloud auth application-default login). Check the plugin configuration in config.yml matches your authentication method.' },
        ],
    },

    {
        name: 'CrowdStrike Falcon',
        slug: 'crowdstrike-falcon',
        iconSlug: 'crowdstrike',
        type: 'saas',
        formats: ['JSON'],
        tagline: 'Endpoint and cloud security with comprehensive Falcon API for findings export',
        description: 'Integrate CrowdStrike Falcon with Vulnesis. Export Falcon security findings via the Falcon API for centralised vulnerability management.',
        keywords: 'CrowdStrike, Falcon, endpoint security, API, JSON, Vulnesis',
        docsUrl: 'https://falcon.crowdstrike.com/documentation/',
        overview: 'CrowdStrike Falcon is a cloud-native endpoint protection platform combining NGAV, EDR, threat intelligence, and vulnerability management. The Falcon API provides programmatic access to detections, incidents, hosts, vulnerabilities (via Spotlight), and threat indicators for integration with vulnerability management platforms like Vulnesis.',
        whatItDoes: 'CrowdStrike Falcon detections represent security events on managed endpoints: malware executions, suspicious processes, lateral movement, and policy violations. The Falcon API (falcon.crowdstrike.com) provides REST endpoints for exporting detections, incidents, vulnerabilities, and host information in JSON format.',
        saasExportSteps: [
            'Create an API client in the Falcon console with the appropriate scopes.',
            'Exchange client credentials for an OAuth 2.0 token.',
            'Export detections: GET https://api.crowdstrike.com/detects/queries/detects/v1',
            'Export vulnerabilities (Spotlight): GET https://api.crowdstrike.com/spotlight/combined/vulnerabilities/v1',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Get access token
TOKEN=$(curl -s -X POST "https://api.crowdstrike.com/oauth2/token" \
  -d "client_id=\${CS_CLIENT_ID}&client_secret=\${CS_CLIENT_SECRET}" \
  | jq -r '.access_token')

# Export detections
curl -s "https://api.crowdstrike.com/detects/queries/detects/v1?limit=100" \
  -H "Authorization: Bearer \${TOKEN}" | jq '.' > falcon-detections.json

vulnesis upload --file falcon-detections.json`,
        troubleshooting: [
            { title: 'API client scope insufficient', solution: 'Ensure your API client has the required scopes: Detections:read, Hosts:read, Spotlight (Vulnerabilities):read. API clients are managed under Support → API Clients & Keys in the Falcon console.' },
        ],
    },

    {
        name: 'AWS Security Hub',
        slug: 'aws-security-hub',
        iconSlug: 'amazoninspector',
        type: 'saas',
        formats: ['SARIF', 'JSON', 'ASFF'],
        tagline: 'AWS centralised security findings service with ASFF format and SARIF export via MITRE SAF',
        description: 'Integrate AWS Security Hub with Vulnesis. Export centralised security findings from AWS Security Hub via the CLI or API, convert to SARIF using MITRE SAF, and upload to Vulnesis.',
        keywords: 'AWS Security Hub, ASFF, SARIF, cloud security, findings, Vulnesis',
        docsUrl: 'https://docs.aws.amazon.com/securityhub/',
        overview: 'AWS Security Hub aggregates and prioritises security findings from AWS services (GuardDuty, Inspector, Macie, IAM Access Analyzer) and third-party tools in a central dashboard. Findings use the Amazon Security Finding Format (ASFF). Convert ASFF to SARIF using the MITRE SAF CLI for Vulnesis upload.',
        whatItDoes: 'Security Hub receives findings from integrated services and security tools, applies security standards checks (CIS AWS Foundations, PCI DSS, AWS Foundational Security Best Practices), and provides a unified view. The AWS CLI exports findings as ASFF JSON which can be converted to SARIF.',
        prerequisites: [
            'AWS account with Security Hub enabled',
            'AWS CLI configured with SecurityHub:GetFindings permission',
            'MITRE SAF CLI for ASFF-to-SARIF conversion: npm install -g @mitre/saf',
        ],
        saasExportSteps: [
            'Enable AWS Security Hub: aws securityhub enable-security-hub',
            'Export findings: aws securityhub get-findings > asff-findings.json',
            'Convert to SARIF: npx @mitre/saf convert asff2hdf -i asff-findings.json -o asff.hdf.json && npx @mitre/saf convert hdf2sarif -i asff.hdf.json -o security-hub.sarif',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Export Security Hub findings as ASFF JSON
aws securityhub get-findings \
  --filters '{"WorkflowStatus":[{"Value":"NEW","Comparison":"EQUALS"}]}' \
  --output json > asff-findings.json

# Convert to SARIF via MITRE SAF
npx @mitre/saf convert asff2hdf -i asff-findings.json -o asff.hdf.json
npx @mitre/saf convert hdf2sarif -i asff.hdf.json -o security-hub.sarif

vulnesis upload --file security-hub.sarif`,
        troubleshooting: [
            { title: 'Security Hub not enabled', solution: 'Enable Security Hub in each AWS region: aws securityhub enable-security-hub --region us-east-1. Security Hub is region-specific and must be enabled in each region separately.' },
        ],
    },

    // ── IaC & Cloud Configuration ──────────────────────────────────────

    {
        name: 'KICS',
        slug: 'kics',
        iconSlug: 'checkmarx',
        type: 'cli',
        formats: ['SARIF'],
        tagline: 'IaC security scanner from Checkmarx',
        description: 'Scan Terraform, CloudFormation, K8s, Ansible, and Dockerfiles for misconfigurations.',
        keywords: 'KICS, Checkmarx, IaC, Terraform, SARIF, Vulnesis',
        docsUrl: 'https://docs.kics.io/',
        repoUrl: 'https://github.com/Checkmarx/kics',
        installMethod: 'go',
        installCommand: 'go install github.com/Checkmarx/kics/v2/cmd/console@latest',
        scanCommand: 'console scan -p . --report-formats sarif -o . --output-name kics',
        scanLanguage: 'bash',
        overview: 'KICS (Keeping Infrastructure as Code Secure) is Checkmarx\'s open-source IaC scanner. It supports Terraform, CloudFormation, Ansible, Kubernetes, Docker, OpenAPI, ARM, and more. KICS ships with 3000+ queries covering security, compliance, and best practices across all major cloud providers and orchestration platforms.',
        whatItDoes: 'KICS parses IaC files into a normalized representation and evaluates them against Rego-based queries. Each query checks for a specific misconfiguration (e.g., "S3 bucket without server-side encryption", "Container running as root", "Security group with unrestricted ingress"). Results are categorized by severity (HIGH, MEDIUM, LOW, INFO) and include the exact line in the IaC file where the misconfiguration occurs.',
        prerequisites: ['Go toolchain (for go install) or Docker'],
        installNotes: 'When installed via <code>go install</code>, the binary is named <code>console</code> not <code>kics</code>: this is because the main package is at <code>cmd/console</code>. Use Docker (<code>checkmarx/kics:latest</code>) for the <code>kics</code> command name.',
        scanExplainer: '-p specifies the path to scan. --report-formats sets the output format (sarif, json, html, etc.). -o specifies the output directory. --output-name sets the filename prefix.',
        outputExplainer: 'Each finding includes a query ID, query name, severity, the platform (terraform, cloudformation, etc.), the file path and line number, and the expected vs actual value. For example: "Query: S3 Bucket SSE Disabled, Severity: HIGH, Expected: aws_s3_bucket.encryption_configuration to be defined, Actual: not defined".',
        advancedCommands: [
            { title: 'Docker (named kics)', code: 'docker run -v $(pwd):/path checkmarx/kics:latest scan -p /path --report-formats sarif -o /path --output-name kics' },
            { title: 'Multiple formats', code: 'console scan -p . --report-formats "sarif,json,html" -o . --output-name kics' },
        ],
        ciSnippet: `- name: Run KICS
  run: docker run -v \${{ github.workspace }}:/path checkmarx/kics:latest scan -p /path --report-formats sarif -o /path --output-name kics
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: kics
    path: kics.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Binary named console', solution: 'go install creates "console" not "kics". Use Docker for the "kics" name.' },
        ],
    },
    {
        name: 'Checkov',
        slug: 'checkov',
        iconSlug: 'checkov',
        type: 'cli',
        formats: ['SARIF', 'CycloneDX', 'SPDX'],
        tagline: 'Policy-as-code IaC scanner for Terraform, CloudFormation, Kubernetes',
        description: 'Integrate Checkov with Vulnesis. Scan IaC for security misconfigurations with SARIF, CycloneDX, and SPDX output.',
        keywords: 'Checkov, IaC, Terraform, CloudFormation, SARIF, Vulnesis',
        docsUrl: 'https://www.checkov.io/',
        repoUrl: 'https://github.com/bridgecrewio/checkov',
        installMethod: 'uv',
        installCommand: 'uv run --with checkov checkov --version',
        scanCommand: 'uv run --with checkov checkov -d . -o sarif --output-file-path .',
        scanLanguage: 'bash',
        overview: 'Checkov is Bridgecrew\'s (now Palo Alto/Prisma Cloud) open-source policy-as-code scanner for infrastructure-as-code. It supports Terraform, CloudFormation, Kubernetes, Helm, ARM, Bicep, Serverless Framework, and Dockerfiles. Checkov ships with <strong>1000+ built-in policies</strong> covering AWS, Azure, GCP, and Kubernetes security best practices. Unlike runtime tools, Checkov catches misconfigurations before deployment, in the PR, not in production.',
        whatItDoes: 'Checkov parses IaC files into a graph representation and evaluates each resource against its policy library. Policies are Python functions that check for specific conditions (e.g., "S3 bucket has encryption enabled", "Security group doesn\'t allow 0.0.0.0/0 ingress"). It also supports custom policies via YAML or Python. The graph-based approach means it can evaluate relationships between resources, for example, checking that a security group attached to an EC2 instance doesn\'t allow SSH from the internet.',
        prerequisites: [
            'Python 3.9+',
        ],
        installNotes: '<code>uv run --with checkov</code> is the cleanest approach. In CI, <code>pip install checkov</code> is standard. Checkov has many dependencies, the install can take 30\u201360 seconds.',
        scanExplainer: '<code>-d .</code> scans the current directory recursively. <code>-o sarif</code> sets output format. <code>--output-file-path</code> specifies the directory for the output file (Checkov writes <code>results_sarif.sarif</code> in that directory, not a custom filename).',
        outputExplainer: 'Each finding references a Checkov policy ID (e.g., <code>CKV_AWS_20</code>, "Ensure the S3 bucket does not have a public ACL"). The SARIF output includes the resource address (e.g., <code>aws_s3_bucket.data</code>), the file path and line number, and the policy description with a link to the Checkov documentation for remediation guidance.',
        sections: [
            {
                heading: 'Framework-specific scanning',
                body: 'By default Checkov scans <strong>all supported frameworks</strong>, which can be slow on large repos. Use the <code>--framework</code> flag to limit scope to the frameworks you care about. This speeds up scans significantly and reduces noise from frameworks you aren\'t using.',
                code: `# Scan only Terraform files
uv run --with checkov checkov -d . --framework terraform -o sarif --output-file-path .

# Scan only Kubernetes manifests
uv run --with checkov checkov -d . --framework kubernetes -o sarif --output-file-path .

# Scan multiple frameworks
uv run --with checkov checkov -d . --framework terraform --framework cloudformation -o sarif --output-file-path .`,
                codeLanguage: 'bash',
            },
            {
                heading: 'Custom policies',
                body: 'Checkov supports custom checks written in <strong>YAML</strong> (simple attribute checks) or <strong>Python</strong> (complex logic). Place custom checks in a directory and point Checkov at them with <code>--external-checks-dir</code>. YAML policies define an attribute path and expected value. Python policies inherit from <code>BaseCheck</code> and implement a <code>scan_resource_conf</code> method.',
                code: `# Run with custom checks from a local directory
uv run --with checkov checkov -d . --external-checks-dir ./custom-checks -o sarif --output-file-path .`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Terraform only', code: 'uv run --with checkov checkov -d . --framework terraform -o sarif --output-file-path .' },
            { title: 'Skip specific checks', code: 'uv run --with checkov checkov -d . --skip-check CKV_AWS_20,CKV_AWS_57 -o sarif --output-file-path .' },
            { title: 'CycloneDX output', code: 'uv run --with checkov checkov -d . -o cyclonedx_json --output-file-path .' },
            { title: 'Soft fail', code: 'uv run --with checkov checkov -d . --soft-fail -o sarif --output-file-path .' },
        ],
        ciSnippet: `- name: Run Checkov
  run: |
    pip install checkov
    checkov -d . -o sarif --output-file-path .
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: checkov
    path: results_sarif.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Output naming', solution: 'Checkov writes to results_sarif.sarif in the --output-file-path directory.' },
            { title: 'Too many checks', solution: 'Use --framework to limit scope, --skip-check to exclude noisy rules.' },
        ],
    },
    {
        name: 'Terrascan',
        slug: 'terrascan',
        iconSlug: 'terrascan',
        type: 'cli',
        formats: ['SARIF'],
        tagline: 'IaC security scanner from Tenable',
        description: 'Integrate Terrascan with Vulnesis. Scan Terraform, CloudFormation, Kubernetes, Helm, and Dockerfiles.',
        keywords: 'Terrascan, Tenable, IaC, Terraform, SARIF, Vulnesis',
        docsUrl: 'https://runterrascan.io/',
        repoUrl: 'https://github.com/tenable/terrascan',
        installMethod: 'binary',
        installCommand: '# Download from https://github.com/tenable/terrascan/releases',
        scanCommand: 'terrascan scan -d . -i terraform -o sarif',
        scanLanguage: 'bash',
        overview: 'Terrascan is Tenable\'s open-source IaC scanner for Terraform, CloudFormation, Kubernetes, Helm, Dockerfile, and ARM templates. Ships with 500+ CIS benchmark policies for AWS, Azure, GCP, and Kubernetes.',
        whatItDoes: 'Terrascan evaluates IaC against Rego-based policies. Each result includes policy ID, severity, resource name, and violation details. SARIF via <code>-o sarif</code>. Also supports <code>github-sarif</code> format for GitHub Code Scanning.',
        advancedCommands: [
            { title: 'Scan Kubernetes', code: 'terrascan scan -d . -i k8s -o sarif' },
            { title: 'Scan Dockerfile', code: 'terrascan scan -d . -i docker -o sarif' },
            { title: 'GitHub-specific SARIF', code: 'terrascan scan -d . -i terraform -o github-sarif' },
        ],
        ciSnippet: `- name: Install Terrascan
  run: |
    curl -L $(curl -s https://api.github.com/repos/tenable/terrascan/releases/latest | grep -o 'https://.*Linux_x86_64.tar.gz') | tar xz terrascan
    sudo mv terrascan /usr/local/bin/
- name: Run Terrascan
  run: terrascan scan -d . -i terraform -o sarif > terrascan.sarif
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: terrascan
    path: terrascan.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'go install fails', solution: 'Terrascan has replace directives in go.mod. Download the binary from GitHub releases.' },
        ],
    },
    {
        name: 'tfsec',
        slug: 'tfsec',
        iconSlug: 'tfsec',
        type: 'cli',
        formats: ['SARIF'],
        tagline: 'Terraform security scanner (deprecated: use Trivy)',
        description: 'tfsec is deprecated and incorporated into Trivy. Migrate to trivy config for continued support.',
        keywords: 'tfsec, Terraform, SARIF, deprecated, Trivy, Vulnesis',
        docsUrl: 'https://github.com/aquasecurity/tfsec',
        installMethod: 'go',
        installCommand: 'go install github.com/aquasecurity/tfsec/cmd/tfsec@latest',
        scanCommand: 'tfsec . --format sarif --out tfsec.sarif',
        scanLanguage: 'bash',
        overview: 'tfsec was a popular Terraform security scanner from Aqua Security. It has been <strong>deprecated</strong>, all rules are now in Trivy via <code>trivy config</code>. Migrate to Trivy for continued support.',
        whatItDoes: 'tfsec analysed Terraform HCL for insecure defaults, overly permissive IAM, unencrypted resources, and public exposure. SARIF via <code>--format sarif</code>. All checks now exist in Trivy.',
        advancedCommands: [
            { title: 'Migrate to Trivy (recommended)', code: '# tfsec is deprecated: use Trivy:\ntrivy config . --format sarif --output trivy-terraform.sarif' },
        ],
        troubleshooting: [
            { title: 'Deprecated', solution: 'Migrate to Trivy: trivy config . --format sarif. All tfsec rules are in Trivy.' },
        ],
    },

    {
        name: 'Snyk IaC',
        slug: 'snyk-iac',
        iconSlug: 'snyk',
        type: 'saas',
        formats: ['SARIF', 'JSON'],
        tagline: 'IaC misconfiguration scanning from Snyk covering Terraform, CloudFormation, Kubernetes, and ARM',
        description: 'Integrate Snyk IaC with Vulnesis. Scan Terraform, CloudFormation, Kubernetes, ARM, and Helm configurations for misconfigurations and export SARIF findings for upload to Vulnesis.',
        keywords: 'Snyk IaC, Terraform, CloudFormation, Kubernetes, SARIF, misconfiguration, Vulnesis',
        docsUrl: 'https://docs.snyk.io/scan-with-snyk/snyk-iac',
        overview: 'Snyk IaC scans infrastructure as code configurations for security misconfigurations across Terraform, CloudFormation, Kubernetes, ARM, and Helm. It identifies misconfigurations that could expose your cloud environments to attack or data breaches, with severity ratings, remediation advice, and policy customisation.',
        whatItDoes: 'Snyk IaC analyses IaC files using the underlying Regula engine and a library of 300+ built-in rules mapped to CIS benchmarks and cloud provider best practices. Results are in SARIF format for GitHub Code Scanning integration or JSON for direct Vulnesis upload.',
        prerequisites: [
            'Snyk CLI installed: npm install -g snyk',
            'Snyk account and SNYK_TOKEN environment variable',
        ],
        saasExportSteps: [
            'Install Snyk CLI: npm install -g snyk',
            'Authenticate: snyk auth or set SNYK_TOKEN',
            'Run IaC scan: snyk iac test --report --sarif-file-output=snyk-iac.sarif',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Scan IaC files
snyk iac test \
  --report \
  --sarif-file-output=snyk-iac.sarif

vulnesis upload --file snyk-iac.sarif`,
        ciSnippet: `- name: Snyk IaC scan
  uses: snyk/actions/iac@master
  env:
    SNYK_TOKEN: \${{ secrets.SNYK_TOKEN }}
  with:
    file: ./terraform/

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: snyk-iac
    path: snyk.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Authentication required', solution: 'Run snyk auth to authenticate, or set SNYK_TOKEN environment variable. For CI, store the token as a repository secret.' },
        ],
    },

    {
        name: 'Template Analyzer',
        slug: 'templateanalyzer',
        iconSlug: 'microsoft',
        type: 'cli',
        language: 'ARM Templates, Bicep',
        formats: ['SARIF', 'JSON'],
        tagline: 'Microsoft\'s security analysis tool for ARM templates and Bicep',
        description: 'Integrate Microsoft Template Analyzer with Vulnesis. Scan Azure ARM templates and Bicep files for security misconfigurations and export SARIF findings for upload to Vulnesis.',
        keywords: 'Template Analyzer, Microsoft, ARM, Bicep, Azure, IaC, SARIF, Vulnesis',
        docsUrl: 'https://github.com/Azure/template-analyzer',
        repoUrl: 'https://github.com/Azure/template-analyzer',
        installMethod: 'dotnet',
        installCommand: `dotnet tool install --global Microsoft.Azure.TemplateAnalyzer

# Verify
template-analyzer --version`,
        installNotes: 'Template Analyzer is a .NET global tool. Requires .NET 6+. It analyzes Azure Resource Manager (ARM) templates and Bicep files for security best practices, using a library of built-in rules.',
        scanCommand: `template-analyzer analyze-template template.json \
  --output-file-format sarif \
  --output-file analyzer-results.sarif`,
        scanExplainer: '<code>analyze-template</code> scans an ARM template or Bicep file. <code>--output-file-format sarif</code> produces SARIF v2.1.0. <code>--output-file</code> writes to a file. Multiple files or directories can be scanned.',
        scanLanguage: 'bash',
        overview: 'Microsoft Template Analyzer (TAnT) is an open-source tool for security analysis of Azure ARM templates and Bicep files. It checks for security misconfigurations including missing encryption, insecure network configurations, missing access controls, and compliance with Azure Security Benchmark.',
        whatItDoes: 'Template Analyzer runs built-in rules against ARM/Bicep configurations and reports violations with severity levels, descriptions, and remediation guidance. It integrates with GitHub Actions for shift-left security in Azure infrastructure pipelines.',
        prerequisites: [
            '.NET 6+ SDK',
            'ARM template files (.json) or Bicep files (.bicep)',
        ],
        advancedCommands: [
            { title: 'Scan a directory of ARM templates', code: `template-analyzer analyze-directory ./arm-templates/ --output-file-format sarif --output-file results.sarif` },
        ],
        ciSnippet: `- name: Install Template Analyzer
  run: dotnet tool install --global Microsoft.Azure.TemplateAnalyzer

- name: Analyze ARM templates
  run: template-analyzer analyze-template template.json --output-file-format sarif --output-file results.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: templateanalyzer
    path: results.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'template-analyzer: command not found', solution: 'Ensure ~/.dotnet/tools is in your PATH: export PATH="$HOME/.dotnet/tools:$PATH". Restart your terminal after installing.' },
        ],
    },

    {
        name: 'Trivy IaC',
        slug: 'trivy-iac',
        iconSlug: 'trivy',
        type: 'cli',
        formats: ['SARIF', 'JSON', 'CycloneDX'],
        tagline: 'Fast, all-in-one IaC misconfiguration scanner for Terraform, CloudFormation, Kubernetes, Helm, and more',
        description: 'Integrate Trivy IaC scanning with Vulnesis. Use trivy config to detect misconfigurations across Terraform, CloudFormation, Kubernetes manifests, Helm charts, ARM, and Dockerfiles.',
        keywords: 'Trivy, IaC, misconfiguration, SARIF, Terraform, Kubernetes, CloudFormation, Helm, Vulnesis',
        docsUrl: 'https://trivy.dev/latest/docs/scanner/misconfiguration/',
        repoUrl: 'https://github.com/aquasecurity/trivy',
        installMethod: 'binary',
        installCommand: `# Homebrew (macOS/Linux)
brew install trivy

# Install script (Linux)
curl -sfL https://raw.githubusercontent.com/aquasecurity/trivy/main/contrib/install.sh | sudo sh -s -- -b /usr/local/bin

# Debian/Ubuntu
sudo apt-get install wget gnupg
wget -qO - https://aquasecurity.github.io/trivy-repo/deb/public.key | gpg --dearmor | sudo tee /usr/share/keyrings/trivy.gpg > /dev/null
echo "deb [signed-by=/usr/share/keyrings/trivy.gpg] https://aquasecurity.github.io/trivy-repo/deb generic main" | sudo tee /etc/apt/sources.list.d/trivy.list
sudo apt-get update && sudo apt-get install trivy`,
        installNotes: 'Trivy is a single statically-linked binary with no runtime dependencies. On first run, Trivy downloads a checks bundle from OCI registry. This requires internet access. For air-gapped environments, use <code>--skip-check-update</code> with a pre-downloaded bundle.',
        scanCommand: `trivy config . \
  --format sarif \
  --output trivy-iac.sarif`,
        scanExplainer: 'The <code>trivy config</code> subcommand scans configuration files rather than container images. Trivy auto-detects IaC types from file content: Terraform (<code>.tf</code>), CloudFormation (YAML/JSON), Kubernetes manifests, Helm charts, Azure ARM templates, and Dockerfiles are all detected automatically. <code>--format sarif</code> writes SARIF v2.1.0 to the specified output file.',
        scanLanguage: 'bash',
        overview: 'Trivy is a comprehensive, open-source security scanner from Aqua Security covering vulnerabilities, misconfigurations, secrets, and SBOMs. The <code>trivy config</code> command focuses specifically on IaC and configuration files. It bundles hundreds of built-in checks powered by OPA Rego policies and can be extended with custom checks. Because Trivy is a single binary, it installs in seconds and runs anywhere.',
        whatItDoes: 'Trivy config scans IaC files for security misconfigurations and compliance violations: open security groups, missing encryption at rest, overly permissive IAM, missing resource limits in Kubernetes manifests, insecure Helm chart defaults, and hundreds more. Each finding includes the resource name, check ID, severity (CRITICAL/HIGH/MEDIUM/LOW), file and line number, and a remediation link.',
        prerequisites: [
            'No runtime dependencies: Trivy is a self-contained binary',
            'Internet access on first run to download checks bundle',
        ],
        sections: [
            {
                heading: 'Targeting specific IaC types',
                body: 'By default Trivy auto-detects all supported IaC formats. Use <code>--misconfig-scanners</code> to limit to specific types.',
                code: `# Terraform and CloudFormation only
trivy config . \
  --misconfig-scanners terraform,cloudformation \
  --format sarif --output trivy-iac.sarif

# Kubernetes manifests only
trivy config ./k8s/ \
  --misconfig-scanners kubernetes \
  --format sarif --output trivy-k8s.sarif`,
                codeLanguage: 'bash',
            },
            {
                heading: 'Scanning Helm charts',
                body: 'Helm charts require template rendering before analysis. Pass <code>--helm-values</code> to provide values files so Trivy can evaluate the rendered manifests accurately.',
                code: `trivy config ./chart/ \
  --helm-values values.yaml \
  --format sarif --output helm.sarif`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Filter by severity', code: `trivy config . --severity CRITICAL,HIGH --format sarif --output trivy-iac.sarif` },
            { title: 'Terraform with tfvars', code: `trivy config . --tf-vars terraform.tfvars --format sarif --output trivy-iac.sarif` },
            { title: 'Combined vuln + misconfig scan', code: `trivy fs . --scanners vuln,misconfig,secret --format sarif --output trivy-full.sarif` },
            { title: 'Docker (no install required)', code: `docker run --rm -v $(pwd):/work aquasec/trivy:latest config /work --format sarif --output /work/trivy-iac.sarif` },
        ],
        ciSnippet: `- name: Trivy IaC scan
  uses: aquasecurity/trivy-action@0.33.1
  with:
    scan-type: 'config'
    scan-ref: '.'
    format: 'sarif'
    output: 'trivy-iac.sarif'
    severity: 'CRITICAL,HIGH,MEDIUM'

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: trivy-iac
    path: trivy-iac.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Checks bundle download fails in CI', solution: 'Add TRIVY_NO_PROGRESS=true to suppress progress output. For air-gapped environments, pre-download with trivy image --download-db-only and use --skip-check-update.' },
            { title: 'False positives on Terraform modules', solution: 'Use --tf-vars to provide variable values for better accuracy. For known FPs, add trivy:ignore:<CHECK_ID> comments above resource blocks in your Terraform files.' },
        ],
    },

    {
        name: 'cfn-lint',
        slug: 'cfn-lint',
        iconSlug: 'amazoninspector',
        type: 'cli',
        language: 'CloudFormation (YAML/JSON)',
        formats: ['SARIF', 'JSON', 'JUnit'],
        tagline: 'Official AWS CloudFormation linter: validates templates against the CloudFormation spec and security rules',
        description: 'Integrate cfn-lint with Vulnesis. Validate AWS CloudFormation templates for correctness, best practices, and security issues. Export findings in SARIF format and upload to Vulnesis.',
        keywords: 'cfn-lint, CloudFormation, AWS, IaC, SARIF, template validation, Vulnesis',
        docsUrl: 'https://github.com/aws-cloudformation/cfn-lint',
        repoUrl: 'https://github.com/aws-cloudformation/cfn-lint',
        installMethod: 'uv',
        installCommand: `# Recommended - run without global install
uv run --with cfn-lint cfn-lint --version

# Install globally with pip
pip install "cfn-lint"

# Or via Homebrew
brew install cfn-lint`,
        installNotes: 'cfn-lint is a Python tool that validates CloudFormation templates against the AWS CloudFormation Resource Specification. Python 3.10–3.13 is required.',
        scanCommand: `uv run --with cfn-lint cfn-lint \
  -f sarif \
  -t template.yaml \
  > cfn-lint.sarif`,
        scanExplainer: 'The <code>-f sarif</code> flag switches cfn-lint output to SARIF v2.1.0. The <code>-t</code> flag accepts one or more template files; glob patterns work too (<code>-t "**/*.yaml"</code>). cfn-lint validates each resource type against the CloudFormation spec, checking property names, types, allowed values, and inter-resource references.',
        scanLanguage: 'bash',
        overview: 'cfn-lint is the official linting tool for AWS CloudFormation, maintained by the AWS CloudFormation team. It validates templates against the CloudFormation Resource Specification, the machine-readable definition of every resource type, property, and their allowed values. Beyond spec validation, it includes security-focused rules for common misconfigurations: unencrypted S3 buckets, public RDS instances, missing deletion protection, and more.',
        whatItDoes: 'cfn-lint parses CloudFormation templates (JSON or YAML) and checks every resource definition against the official spec. It catches type mismatches, invalid property names, missing required properties, invalid condition references, and security anti-patterns. Each finding includes a rule ID (e.g., <code>W3045</code>), severity, file, line number, and documentation link.',
        prerequisites: [
            'Python 3.10–3.13',
            'CloudFormation template files (YAML or JSON)',
        ],
        sections: [
            {
                heading: 'Scanning multiple templates',
                body: 'cfn-lint accepts glob patterns to scan entire directories.',
                code: `# Scan all YAML files recursively
uv run --with cfn-lint cfn-lint -f sarif -t "**/*.yaml" > cfn-lint.sarif`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'JSON output', code: `uv run --with cfn-lint cfn-lint -f json -t template.yaml > cfn-lint.json` },
            { title: 'Region-specific validation', code: `uv run --with cfn-lint cfn-lint -f sarif -r us-east-1 -t template.yaml > cfn-lint.sarif` },
            { title: 'Ignore specific rules', code: `uv run --with cfn-lint cfn-lint -f sarif -i W3045 E3030 -t template.yaml > cfn-lint.sarif` },
        ],
        ciSnippet: `- name: Scan CloudFormation with cfn-lint
  run: |
    pip install cfn-lint
    cfn-lint -f sarif -t "**/*.yaml" > cfn-lint.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: cfn-lint
    path: cfn-lint.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Exit code 2/4/8 in CI', solution: 'cfn-lint uses bitwise exit codes: 2=errors, 4=warnings, 8=informational. Use || true to continue regardless, or check specific exit codes in your CI logic.' },
            { title: 'Template format error', solution: 'cfn-lint requires a valid JSON or YAML CloudFormation template with a top-level Resources key. SAM templates require --include-checks I for SAM transform rules.' },
        ],
    },

    {
        name: 'cfn-nag',
        slug: 'cfn-nag',
        iconSlug: 'amazoninspector',
        type: 'cli',
        language: 'CloudFormation (YAML/JSON)',
        formats: ['JSON', 'SARIF'],
        tagline: 'Security-focused CloudFormation linter: finds IAM wildcards, open security groups, and missing encryption',
        description: 'Integrate cfn-nag with Vulnesis. Scan AWS CloudFormation templates for dangerous security patterns and export JSON findings for upload to Vulnesis.',
        keywords: 'cfn-nag, CloudFormation, AWS, security, IaC, IAM, security groups, Vulnesis',
        docsUrl: 'https://github.com/stelligent/cfn_nag',
        repoUrl: 'https://github.com/stelligent/cfn_nag',
        installMethod: 'gem',
        installCommand: `gem install cfn-nag

# Verify installation
cfn_nag_scan --version`,
        installNotes: 'cfn-nag is a Ruby gem requiring Ruby 2.5+. On macOS, the system Ruby may be too old, install a current Ruby with Homebrew first (<code>brew install ruby</code>). For CI, the <code>stelligent/cfn-nag</code> Docker image avoids Ruby version issues.',
        scanCommand: `# Scan a template and output JSON
cfn_nag_scan --input-path template.yaml --output-format json > cfn-nag.json

# SARIF output via GitHub Action (recommended)
# uses: stelligent/cfn-nag-sarif-action@main`,
        scanExplainer: 'cfn-nag natively outputs text or JSON (<code>--output-format json</code>). SARIF export requires the <code>stelligent/cfn-nag-sarif-action</code> GitHub Action. The <code>--input-path</code> flag accepts a single template file or a directory (scans all .json, .yaml, .yml, .template files recursively).',
        scanLanguage: 'bash',
        overview: 'cfn-nag is a security-focused linter for CloudFormation from Stelligent. Unlike cfn-lint which validates template correctness, cfn-nag targets security anti-patterns: IAM policies with <code>*</code> actions, security groups with <code>0.0.0.0/0</code> ingress, S3 buckets without server-side encryption, RDS instances without storage encryption, and hardcoded password strings.',
        whatItDoes: 'cfn-nag analyses each CloudFormation resource definition against a library of security rules. Violations are classified as WARN (zero exit code) or FAIL (non-zero exit code). Rules cover IAM, EC2 security groups, S3, RDS, CloudTrail, Lambda, API Gateway, and more. Custom rules can be added via Ruby classes.',
        prerequisites: [
            'Ruby 2.5+ (or Docker)',
            'CloudFormation template files',
        ],
        sections: [
            {
                heading: 'SARIF output via GitHub Action',
                body: 'The official <code>stelligent/cfn-nag-sarif-action</code> GitHub Action runs cfn-nag and converts output to SARIF automatically.',
                code: `- name: cfn-nag SARIF scan
  uses: stelligent/cfn-nag-sarif-action@main
  with:
    input-path: cloudformation/

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: cfn-nag
    path: cfn-nag.sarif
    if-no-files-found: warn`,
                codeLanguage: 'yaml',
            },
        ],
        advancedCommands: [
            { title: 'Docker scan (no Ruby required)', code: `docker run --rm -v $(pwd):/work stelligent/cfn_nag cfn_nag_scan --input-path /work/ --output-format json` },
            { title: 'Allow specific rules via profile', code: `cfn_nag_scan --input-path template.yaml --profile-path profile.yaml` },
        ],
        ciSnippet: `- name: Install cfn-nag
  run: gem install cfn-nag

- name: Scan CloudFormation templates
  run: cfn_nag_scan --input-path cloudformation/ --output-format json > cfn-nag.json

- name: Upload to Vulnesis
  run: vulnesis upload --file cfn-nag.json`,
        troubleshooting: [
            { title: 'gem install fails on macOS', solution: 'Install a user-writable Ruby with brew install ruby, then ensure it\'s first in PATH: export PATH="/usr/local/opt/ruby/bin:$PATH".' },
            { title: 'No SARIF output from cfn_nag_scan', solution: 'cfn-nag does not have a native --output-format sarif. Use JSON output and convert with cfn-nag-to-sarif, or use the stelligent/cfn-nag-sarif-action GitHub Action.' },
        ],
    },

    {
        name: 'terraform-compliance',
        slug: 'terraform-compliance',
        iconSlug: 'terraform',
        type: 'cli',
        language: 'Terraform',
        formats: ['JSON'],
        tagline: 'BDD-style compliance testing for Terraform plans using Gherkin',
        description: 'Integrate terraform-compliance with Vulnesis. Write BDD-style compliance tests in Gherkin for your Terraform plans and export JSON results for upload to Vulnesis.',
        keywords: 'terraform-compliance, Terraform, BDD, compliance, Gherkin, IaC, Vulnesis',
        docsUrl: 'https://terraform-compliance.com/',
        repoUrl: 'https://github.com/terraform-compliance/cli',
        installMethod: 'uv',
        installCommand: `# Install with pip
pip install terraform-compliance

# Or via uv
uv run --with terraform-compliance terraform-compliance --help`,
        installNotes: 'terraform-compliance is a Python CLI that reads Terraform plans (JSON format) and evaluates them against BDD-style compliance tests written in Gherkin (.feature files). Run <code>terraform plan -out=tfplan && terraform show -json tfplan > plan.json</code> first to generate the plan JSON.',
        scanCommand: `# Generate Terraform plan JSON first
terraform plan -out=tfplan
terraform show -json tfplan > plan.json

# Run compliance tests
terraform-compliance \
  -f ./compliance-tests/ \
  -p plan.json \
  --junit-xml compliance-results.xml`,
        scanExplainer: '<code>-f</code> points to the directory containing your Gherkin .feature test files. <code>-p</code> is the Terraform plan JSON. <code>--junit-xml</code> produces JUnit XML output for CI test reporting. For JSON, use <code>--json</code> instead.',
        scanLanguage: 'bash',
        overview: 'terraform-compliance brings behaviour-driven development (BDD) testing to Terraform. You write compliance requirements in Gherkin (the same language used by Cucumber) and terraform-compliance evaluates them against your Terraform plan. This enables human-readable security requirements that double as automated tests.',
        whatItDoes: 'terraform-compliance reads Terraform plan JSON and evaluates Gherkin feature files against the planned resources. Scenarios can check resource configurations (encryption enabled, specific tags present, CIDR blocks not too broad, etc.). Failing scenarios are reported as test failures with descriptive messages.',
        prerequisites: [
            'Python 3.8+',
            'Terraform CLI installed (for plan generation)',
            'Gherkin .feature test files',
        ],
        advancedCommands: [
            { title: 'JSON output', code: `terraform-compliance -f ./compliance-tests/ -p plan.json --json > compliance.json` },
        ],
        ciSnippet: `- name: Generate Terraform plan
  run: |
    terraform init
    terraform plan -out=tfplan
    terraform show -json tfplan > plan.json

- name: Run compliance tests
  run: |
    pip install terraform-compliance
    terraform-compliance -f ./compliance-tests/ -p plan.json --junit-xml compliance-results.xml

- name: Upload results to Vulnesis
  run: vulnesis upload --file compliance-results.xml`,
        troubleshooting: [
            { title: 'plan.json parsing errors', solution: 'Ensure the plan was generated with a compatible Terraform version. Different Terraform versions produce different plan JSON schemas. terraform-compliance supports Terraform 0.12+ plans.' },
        ],
    },

    {
        name: 'Pulumi Policy',
        slug: 'pulumi-policy',
        iconSlug: 'pulumi',
        type: 'cli',
        language: 'TypeScript / Python / Go (Pulumi IaC)',
        formats: ['JSON'],
        tagline: 'Policy as code for Pulumi infrastructure using CrossGuard',
        description: 'Integrate Pulumi CrossGuard Policy with Vulnesis. Enforce security and compliance policies on Pulumi infrastructure deployments and export violation findings for Vulnesis.',
        keywords: 'Pulumi, CrossGuard, Policy as Code, IaC, compliance, JSON, Vulnesis',
        docsUrl: 'https://www.pulumi.com/docs/using-pulumi/crossguard/',
        overview: 'Pulumi CrossGuard (Policy as Code) allows you to enforce security and compliance standards on your Pulumi infrastructure. Policies are written in TypeScript or Python as Policy Packs and evaluated against Pulumi stacks during preview and update operations.',
        whatItDoes: 'CrossGuard policies check Pulumi resource configurations against security best practices. Violations can be set to block deployments (mandatory) or warn (advisory). Results are reported in the Pulumi console output and can be exported for Vulnesis integration.',
        prerequisites: [
            'Pulumi CLI installed',
            'Pulumi account or self-managed backend',
            'Policy Pack created (TypeScript or Python)',
        ],
        saasExportSteps: [
            'Create a Policy Pack: pulumi policy new aws-typescript',
            'Configure your policies in index.ts',
            'Run with policies: pulumi preview --policy-pack ./policy-pack/',
            'Export violations from the Pulumi Service API.',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Run Pulumi preview with policy enforcement
pulumi preview --policy-pack ./policy-pack/ --json > pulumi-preview.json

# Extract violations from preview output
cat pulumi-preview.json | jq '.diagnostics[] | select(.severity == "error")' > policy-violations.json

vulnesis upload --file policy-violations.json`,
        troubleshooting: [
            { title: 'Policy Pack not found', solution: 'Ensure the policy pack path is correct relative to your current directory. The policy pack must have a package.json (TypeScript) or requirements.txt (Python) and an index file.' },
        ],
    },

    {
        name: 'Pike',
        slug: 'pike',
        iconSlug: 'terraform',
        type: 'cli',
        language: 'Terraform',
        formats: ['JSON'],
        tagline: 'Generate minimal IAM permissions for your Terraform code',
        description: 'Integrate Pike with Vulnesis. Analyse Terraform code to generate the minimal IAM permissions required and identify over-permissive configurations.',
        keywords: 'Pike, IAM, least privilege, Terraform, AWS, permissions, Vulnesis',
        docsUrl: 'https://github.com/JamesWoolfenden/pike',
        repoUrl: 'https://github.com/JamesWoolfenden/pike',
        installMethod: 'go',
        installCommand: `go install github.com/JamesWoolfenden/pike@latest

# Verify
pike --version`,
        installNotes: 'Pike is a Go CLI that analyses Terraform code and generates the minimal IAM policy required to deploy it. It helps implement the principle of least privilege by ensuring your Terraform execution role has only the permissions it needs.',
        scanCommand: `pike scan -d ./terraform/ --output json > pike-report.json`,
        scanExplainer: '<code>pike scan -d</code> analyses Terraform configuration in the specified directory and outputs the required IAM permissions. Use <code>--output json</code> for machine-readable output. The report shows the minimum IAM policy needed and any over-permissions.',
        scanLanguage: 'bash',
        overview: 'Pike analyses Terraform resource configurations and determines the exact AWS IAM permissions required to deploy them. This helps security teams enforce least privilege by reviewing and approving only the minimum necessary permissions before deployment.',
        whatItDoes: 'Pike reads Terraform resource types and their configurations, maps them to the required IAM actions, and generates a minimal IAM policy document. It can compare against existing policies to identify over-permissions.',
        prerequisites: [
            'Go 1.21+ (for go install)',
            'Terraform configuration files (.tf)',
        ],
        advancedCommands: [
            { title: 'Generate IAM policy JSON', code: `pike make -d ./terraform/ > iam-policy.json` },
        ],
        ciSnippet: `- name: Install Pike
  run: go install github.com/JamesWoolfenden/pike@latest

- name: Analyze IAM permissions
  run: pike scan -d ./terraform/ --output json > pike-report.json

- name: Upload to Vulnesis
  run: vulnesis upload --file pike-report.json`,
        troubleshooting: [
            { title: 'pike: command not found', solution: 'Ensure $GOPATH/bin is in PATH: export PATH="$PATH:$(go env GOPATH)/bin".' },
        ],
    },

    {
        name: 'Regula',
        slug: 'regula',
        iconSlug: 'regula',
        type: 'cli',
        formats: ['SARIF', 'JSON'],
        tagline: 'OPA-based IaC compliance checker: archived in Sept 2024, functionality in Snyk IaC',
        description: 'Integrate Regula with Vulnesis. Check Terraform, CloudFormation, Kubernetes, and ARM templates against OPA Rego rules. Note: Regula was archived Sept 2024; consider Trivy IaC or Checkov for new projects.',
        keywords: 'Regula, OPA, IaC, SARIF, Terraform, CloudFormation, Kubernetes, compliance, Vulnesis',
        docsUrl: 'https://github.com/fugue/regula',
        repoUrl: 'https://github.com/fugue/regula',
        installMethod: 'binary',
        installCommand: `# Homebrew (macOS/Linux): last release v3.4.0
brew tap fugue/regula
brew install regula

# Binary download
curl -L https://github.com/fugue/regula/releases/latest/download/regula_Linux_x86_64.tar.gz | tar xz
sudo mv regula /usr/local/bin/`,
        installNotes: '⚠️ Regula was <strong>archived on September 3, 2024</strong> and is no longer maintained. The last release is v3.4.0. The Rego rule engine and rules have been migrated to <strong>Snyk IaC</strong>. Regula binaries still function but will not receive security updates. For new projects, consider Trivy IaC, Checkov, or Snyk IaC instead.',
        scanCommand: `regula run . \
  --format sarif \
  > regula.sarif`,
        scanExplainer: 'The <code>regula run</code> command evaluates IaC files against Regula\'s built-in OPA Rego rules. <code>--format sarif</code> produces SARIF v2.1.0. Regula auto-detects Terraform source files (<code>.tf</code>), CloudFormation templates, Kubernetes manifests, and Azure ARM JSON.',
        scanLanguage: 'bash',
        overview: 'Regula was an OPA-based IaC compliance tool from Fugue that checked Terraform, CloudFormation, Kubernetes, and ARM templates against 300+ built-in rules mapped to CIS benchmarks and cloud provider best practices. It was archived when Fugue was acquired and the engine integrated into Snyk IaC.',
        whatItDoes: 'Regula evaluated IaC resource definitions against Rego rules for insecure configurations: open security groups, unencrypted storage, overly permissive IAM, missing logging, and CIS benchmark compliance. Each finding includes the rule ID, severity, resource name, file path, and policy rationale.',
        prerequisites: [
            'Regula binary (last release v3.4.0)',
            'Note: no updates since September 2024: evaluate alternatives for production use',
        ],
        sections: [
            {
                heading: 'Recommended alternatives',
                body: 'Since Regula is archived, these actively maintained tools cover the same IaC security space.',
                code: `# Trivy IaC (recommended)
trivy config . --format sarif --output trivy-iac.sarif

# Checkov (Python)
uv run --with checkov checkov -d . --output sarif > checkov.sarif

# Snyk IaC (uses Regula engine, commercially maintained)
snyk iac test --report --sarif-file-output=snyk-iac.sarif`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'JSON output', code: `regula run . --format json > regula.json` },
            { title: 'Custom rules', code: `regula run . --include ./custom-rules/ --format sarif > regula.sarif` },
        ],
        ciSnippet: `- name: Run Regula IaC scan
  run: |
    curl -L https://github.com/fugue/regula/releases/latest/download/regula_Linux_x86_64.tar.gz | tar xz
    sudo mv regula /usr/local/bin/
    regula run . --format sarif > regula.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: regula
    path: regula.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Project is archived: should I use Regula?', solution: 'For existing v3.4.0 pipelines, it still works. For new security initiatives, migrate to Trivy IaC (trivy config), Checkov, or Snyk IaC which receive active updates.' },
        ],
    },

    // ── Secret Scanning ────────────────────────────────────────────────

    {
        name: 'Gitleaks',
        slug: 'gitleaks',
        iconSlug: 'gitleaks',
        type: 'cli',
        formats: ['SARIF'],
        tagline: 'Git secret scanner with SARIF output',
        description: 'Integrate Gitleaks with Vulnesis. Scan git repositories and directories for leaked secrets, API keys, and tokens.',
        keywords: 'Gitleaks, secrets, SARIF, git, API keys, Vulnesis',
        docsUrl: 'https://github.com/gitleaks/gitleaks',
        repoUrl: 'https://github.com/gitleaks/gitleaks',
        installMethod: 'go',
        installCommand: 'go install github.com/zricethezav/gitleaks/v8@latest',
        scanCommand: 'gitleaks dir . -f sarif --report-path gitleaks.sarif',
        scanLanguage: 'bash',
        overview: 'Gitleaks scans git repositories and directories for hardcoded secrets. API keys, tokens, passwords, private keys, and cloud credentials. It uses regex patterns with entropy analysis to reduce false positives. The built-in ruleset covers <strong>AWS, GCP, Azure, GitHub, Slack, Stripe, Twilio, SendGrid</strong>, and hundreds more services.',
        whatItDoes: 'Gitleaks has two primary scan modes. <code>gitleaks git</code> scans the <strong>full git history</strong> (every commit, every branch) which is essential for finding secrets that were committed and then deleted. <code>gitleaks dir</code> scans the <strong>current filesystem state</strong> only, which is faster and suitable for CI pre-commit checks. Each match is validated against allowlists and entropy thresholds to reduce noise.',
        prerequisites: ['Go toolchain (for go install) or Homebrew'],
        installNotes: 'The <code>go install</code> path is <code>github.com/zricethezav/gitleaks/v8@latest</code>. Note <strong>zricethezav</strong>, not the gitleaks GitHub org. The Go module path was set before the repo was transferred to the gitleaks org and hasn\'t been updated.',
        scanExplainer: '<code>gitleaks dir .</code> scans the current directory for secrets in the working tree. <code>-f sarif</code> sets SARIF output format. <code>--report-path</code> writes the report to a file. Note: the <code>detect</code> and <code>protect</code> subcommands were deprecated in v8.19.0: use <code>git</code>, <code>dir</code>, and <code>stdin</code> instead.',
        outputExplainer: 'Each finding includes the rule name (e.g., <code>aws-access-key-id</code>), the matched string (partially redacted in reports), file path, line number, and commit hash (for git history scans). High-entropy matches are more likely to be real secrets. The SARIF output maps each Gitleaks rule to a SARIF <code>reportingDescriptor</code> with the rule description and severity.',
        sections: [
            {
                heading: 'Scanning git history',
                body: 'The <code>gitleaks git</code> command scans every commit in the repository history. This is critical because secrets that were committed and later removed in a subsequent commit are still in the git history and can be recovered by anyone who clones the repo. A clean working tree does not mean your secrets are safe.',
                code: `# Scan full git history
gitleaks git . -f sarif --report-path gitleaks-history.sarif

# Scan a specific branch
gitleaks git . --branch=main -f sarif --report-path gitleaks.sarif

# Scan since a specific commit
gitleaks git . --log-opts="--since=2024-01-01" -f sarif --report-path gitleaks.sarif`,
                codeLanguage: 'bash',
            },
            {
                heading: 'Baseline for incremental scanning',
                body: 'In CI, you often want to alert only on <strong>new</strong> secrets, not re-report known ones. The <code>--baseline-path</code> flag compares the current scan against a previous report and suppresses findings that already exist in the baseline. Run a full scan once to create the baseline, then use it in subsequent CI runs.',
                code: `# Create initial baseline
gitleaks dir . -f json --report-path baseline.json

# CI run: only alert on new findings
gitleaks dir . -f sarif --report-path gitleaks.sarif --baseline-path baseline.json`,
                codeLanguage: 'bash',
            },
            {
                heading: 'Custom rules in .gitleaks.toml',
                body: 'The default ruleset covers most cloud providers and SaaS services. For organisation-specific patterns (internal API keys, custom token formats), add rules to a <code>.gitleaks.toml</code> config file. Rules use Go regex syntax and support allowlists for known false positives.',
                code: `# .gitleaks.toml
title = "Custom Gitleaks Config"

[[rules]]
id = "internal-api-key"
description = "Internal API key pattern"
regex = '''MYORG-[A-Za-z0-9]{32}'''
keywords = ["MYORG-"]
tags = ["internal", "api-key"]

[[rules.allowlists]]
description = "Test fixtures"
paths = ['''tests/fixtures/.*''']`,
                codeLanguage: 'toml',
                codeFilename: '.gitleaks.toml',
            },
        ],
        advancedCommands: [
            { title: 'Scan git history', code: 'gitleaks git . -f sarif --report-path gitleaks.sarif' },
            { title: 'Scan from stdin (pipe)', code: 'cat secrets.txt | gitleaks stdin -f sarif --report-path gitleaks.sarif' },
            { title: 'Use baseline to ignore known findings', code: 'gitleaks dir . -f sarif --report-path gitleaks.sarif --baseline-path baseline.json' },
            { title: 'Use custom config', code: 'gitleaks dir . -f sarif --report-path gitleaks.sarif -c .gitleaks.toml' },
        ],
        ciSnippet: `- name: Install Gitleaks
  run: go install github.com/zricethezav/gitleaks/v8@latest
- name: Run Gitleaks
  run: gitleaks dir . -f sarif --report-path gitleaks.sarif
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: gitleaks
    path: gitleaks.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'go install path error', solution: 'Must use github.com/zricethezav/gitleaks/v8@latest (not github.com/gitleaks/gitleaks/v8). The Go module path differs from the GitHub org.' },
            { title: 'Too many false positives', solution: 'Create a .gitleaks.toml config with allowlists, or use --baseline-path to suppress known findings.' },
            { title: 'detect vs dir command', solution: 'The detect and protect commands were deprecated in v8.19.0. Use git, dir, and stdin instead.' },
        ],
    },
    {
        name: 'TruffleHog',
        slug: 'trufflehog',
        iconSlug: 'trufflehog',
        type: 'cli',
        formats: ['SARIF'],
        tagline: 'Credential scanner for git, filesystems, and cloud services',
        description: 'Integrate TruffleHog with Vulnesis. Scan for leaked credentials across git repos, filesystems, S3, GCS, and more. Outputs JSON.',
        keywords: 'TruffleHog, secrets, credentials, git, Vulnesis',
        docsUrl: 'https://trufflesecurity.com/trufflehog',
        repoUrl: 'https://github.com/trufflesecurity/trufflehog',
        installMethod: 'binary',
        installCommand: 'curl -sSfL https://raw.githubusercontent.com/trufflesecurity/trufflehog/main/scripts/install.sh | sh -s -- -b /usr/local/bin',
        scanCommand: 'trufflehog filesystem --json . > trufflehog.json',
        scanLanguage: 'bash',
        overview: 'TruffleHog is TruffleSecurity\'s credential scanner that goes beyond regex matching. It <strong>verifies</strong> detected secrets by actually testing them against the service APIs, a finding marked "verified" means the credential is live and working. This dramatically reduces false positives compared to entropy-only or regex-only scanners. TruffleHog scans git repos, filesystems, S3 buckets, GCS buckets, Docker images, and CI/CD environments.',
        whatItDoes: 'TruffleHog uses three detection methods: <strong>regex patterns</strong> (for known credential formats like AWS keys, GitHub tokens), <strong>entropy analysis</strong> (for high-randomness strings that look like secrets), and <strong>verification</strong> (actually calling the API to check if the credential works). The verification step is what sets TruffleHog apart, instead of thousands of "possible secrets", you get a focused list of confirmed live credentials that need immediate rotation.',
        prerequisites: ['Binary download (curl install script): cannot use go install'],
        installNotes: 'TruffleHog cannot be installed via <code>go install</code> because the go.mod has replace directives. Use the official install script. Docker is also available: <code>docker pull trufflesecurity/trufflehog</code>.',
        scanExplainer: '<code>trufflehog filesystem</code> scans the current directory. <code>--json</code> produces JSON Lines output (one JSON object per finding). TruffleHog does <strong>not</strong> produce SARIF natively, upload the JSON file to Vulnesis which handles conversion. Use <code>--only-verified</code> to show only secrets confirmed to be live.',
        outputExplainer: 'Each finding includes the detector name (e.g., "AWS", "GitHub", "Slack"), the raw secret (partially redacted in output), the source location (file path or git commit), and critically whether the secret was <strong>verified</strong> (confirmed working) or just detected by pattern/entropy. Verified findings demand immediate action, rotate the credential now.',
        advancedCommands: [
            { title: 'Scan git history', code: 'trufflehog git --json file://. > trufflehog.json' },
            { title: 'Scan GitHub org', code: 'trufflehog github --org=myorg --json > trufflehog.json' },
            { title: 'Verified secrets only', code: 'trufflehog filesystem --only-verified --json . > trufflehog.json' },
        ],
        ciSnippet: `- name: Install TruffleHog
  run: curl -sSfL https://raw.githubusercontent.com/trufflesecurity/trufflehog/main/scripts/install.sh | sh -s -- -b /usr/local/bin
- name: Run TruffleHog
  run: trufflehog filesystem --only-verified --json . > trufflehog.json
- name: Upload to Vulnesis
  run: vulnesis upload --file trufflehog.json`,
        troubleshooting: [
            { title: 'No SARIF output', solution: 'TruffleHog outputs JSON only. Upload JSON to Vulnesis which handles conversion.' },
            { title: 'go install fails', solution: 'Cannot use go install (replace directives). Use the curl install script.' },
        ],
    },

    {
        name: 'GitGuardian',
        slug: 'gitguardian',
        iconSlug: 'gitguardian',
        type: 'saas',
        formats: ['SARIF', 'JSON'],
        tagline: 'Enterprise secret detection platform with ggshield CLI, detects 500+ secret types',
        description: 'Integrate GitGuardian with Vulnesis via the ggshield CLI. Scan git history, files, CI pipelines, and container images for hardcoded secrets. Export findings as SARIF for upload to Vulnesis.',
        keywords: 'GitGuardian, ggshield, secrets, SARIF, API keys, credentials, Vulnesis',
        docsUrl: 'https://docs.gitguardian.com/ggshield-docs/',
        repoUrl: 'https://github.com/GitGuardian/ggshield',
        installMethod: 'uv',
        installCommand: `# Recommended - run without global install
uv run --with ggshield ggshield --version

# Install globally with pip
pip install ggshield

# Or with pipx
pipx install ggshield`,
        installNotes: 'ggshield requires a GitGuardian API key for secret detection. Set the <code>GITGUARDIAN_API_KEY</code> environment variable or run <code>ggshield auth login</code>. A free personal account at dashboard.gitguardian.com provides an API key.',
        scanCommand: `# Scan a git repository (full history)
ggshield secret scan repo . \
  --output ggshield.sarif \
  --format sarif

# Scan current directory files (no git history)
ggshield secret scan path . \
  --recursive \
  --output ggshield.sarif \
  --format sarif`,
        scanExplainer: 'The <code>ggshield secret scan repo</code> command scans the full git commit history. <code>--format sarif</code> produces SARIF v2.1.0. Use <code>secret scan path</code> to scan file contents without git history context. The <code>--with-incident-details</code> flag enriches SARIF output with additional information from the GitGuardian dashboard.',
        scanLanguage: 'bash',
        overview: 'GitGuardian is an enterprise secret detection platform that combines a high-recall detection engine with API validation to confirm whether discovered credentials are active. The ggshield CLI provides local scanning for git repositories, individual files, directories, Docker images, and CI pipelines. It detects 500+ secret types including API keys, OAuth tokens, private keys, and database connection strings.',
        whatItDoes: 'ggshield scans git commits, staged files, or directory contents for patterns matching known credential formats. When a potential secret is found, it optionally validates the secret against the provider\'s API to confirm whether it is active. Findings include the secret type, file path, commit hash, detector name, and whether the secret is confirmed active.',
        prerequisites: [
            'GitGuardian account (free at dashboard.gitguardian.com)',
            'GITGUARDIAN_API_KEY environment variable set, or ggshield auth login completed',
            'Python 3.8+',
        ],
        sections: [
            {
                heading: 'CI pipeline scanning',
                body: 'In CI, use <code>ggshield secret scan ci</code> to scan only the commits introduced by the current pipeline run, much faster than scanning the full history.',
                code: `# Scan only commits in the current CI push
ggshield secret scan ci \
  --format sarif \
  --output ggshield-ci.sarif`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Scan Docker images', code: `ggshield secret scan docker myimage:latest --format sarif --output ggshield-docker.sarif` },
            { title: 'Exclude paths', code: `ggshield secret scan path . --recursive --exclude "tests/**" --format sarif --output ggshield.sarif` },
            { title: 'JSON output', code: `ggshield secret scan repo . --format json --output ggshield.json` },
        ],
        ciSnippet: `- name: GitGuardian Shield scan
  uses: GitGuardian/ggshield-action@v1
  env:
    GITHUB_PUSH_BEFORE_SHA: \${{ github.event.before }}
    GITHUB_DEFAULT_BRANCH: \${{ github.event.repository.default_branch }}
    GITGUARDIAN_API_KEY: \${{ secrets.GITGUARDIAN_API_KEY }}
  with:
    args: secret scan ci --format sarif --output ggshield.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: gitguardian
    path: ggshield.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Authentication error: invalid API key', solution: 'Set GITGUARDIAN_API_KEY as an environment variable. Get your API key from the GitGuardian dashboard at dashboard.gitguardian.com/api → Create API key.' },
            { title: 'scan repo is very slow on large repositories', solution: 'Use --since-commit HASH to scan only from a specific commit, or use secret scan ci in CI environments which automatically detects and scans only commits in the current push.' },
        ],
    },
    {
        name: 'detect-secrets',
        slug: 'detect-secrets',
        iconSlug: 'detectsecrets',
        type: 'cli',
        formats: ['SARIF'],
        tagline: 'Enterprise secret detection with baseline management',
        description: 'Integrate detect-secrets with Vulnesis. Scan code for secrets using heuristics and rules, with a baseline system for tracking known secrets and false positives.',
        keywords: 'detect-secrets, Yelp, secrets, baseline, Vulnesis',
        docsUrl: 'https://github.com/Yelp/detect-secrets',
        repoUrl: 'https://github.com/Yelp/detect-secrets',
        installMethod: 'uv',
        installCommand: 'uv run --with detect-secrets detect-secrets --version',
        scanCommand: 'uv run --with detect-secrets detect-secrets scan > .secrets.baseline',
        scanLanguage: 'bash',
        overview: 'detect-secrets is Yelp\'s enterprise secret detection tool using a <strong>baseline</strong> approach: it tracks known secrets and only alerts on new ones. Practical for legacy codebases with existing secrets that can\'t all be rotated immediately.',
        whatItDoes: 'Scans files using regex patterns and entropy analysis. Outputs a JSON baseline file listing detected secrets. The <code>audit</code> command lets you mark false positives interactively. They\'re remembered and excluded from future alerts.',
        advancedCommands: [
            { title: 'Create initial baseline', code: 'uv run --with detect-secrets detect-secrets scan > .secrets.baseline' },
            { title: 'Scan all files (not just git-tracked)', code: 'uv run --with detect-secrets detect-secrets scan --all-files > .secrets.baseline' },
            { title: 'Audit the baseline interactively', code: 'uv run --with detect-secrets detect-secrets audit .secrets.baseline' },
            { title: 'Show audit report', code: 'uv run --with detect-secrets detect-secrets audit --report .secrets.baseline' },
            { title: 'Update existing baseline', code: 'uv run --with detect-secrets detect-secrets scan --baseline .secrets.baseline' },
        ],
        ciSnippet: `- name: Run detect-secrets
  run: |
    pip install detect-secrets
    detect-secrets scan --baseline .secrets.baseline
    detect-secrets audit --report .secrets.baseline
- name: Upload to Vulnesis
  run: vulnesis upload --file .secrets.baseline`,
        troubleshooting: [
            { title: 'Proprietary format', solution: 'detect-secrets outputs a JSON baseline file, not SARIF. Upload the .secrets.baseline file to Vulnesis which handles conversion.' },
            { title: 'Too many false positives', solution: 'Run detect-secrets audit to interactively mark false positives. They are saved in the baseline and ignored on future scans.' },
            { title: 'Scan only current state', solution: 'detect-secrets scans current files, not git history. Use Gitleaks or TruffleHog for historical scanning.' },
        ],
    },

    {
        name: 'GitHub Secret Scanning',
        slug: 'github-secret-scanning',
        iconSlug: 'github',
        type: 'saas',
        formats: ['JSON'],
        tagline: 'GitHub\'s built-in secret detection, automatically scans all commits for 200+ token types',
        description: 'Integrate GitHub Secret Scanning alerts with Vulnesis. Export secret scanning alerts via the GitHub REST API for centralised tracking and remediation.',
        keywords: 'GitHub, secret scanning, GitHub Advanced Security, Vulnesis',
        docsUrl: 'https://docs.github.com/en/code-security/secret-scanning',
        overview: 'GitHub Secret Scanning is a built-in GitHub feature that automatically scans every commit pushed to a repository for known secret patterns. For public repositories, it is enabled by default at no cost. For private repositories, it requires GitHub Advanced Security. GitHub maintains partnerships with 100+ service providers (AWS, Google, Azure, Stripe, Slack, Twilio) to detect their specific token formats.',
        whatItDoes: 'GitHub Secret Scanning detects 200+ secret types including cloud provider keys, API tokens, OAuth tokens, private keys, and database connection strings. When a secret is found, GitHub creates an alert visible in the repository\'s Security tab and notifies administrators. Push protection can block commits containing secrets before they are stored in git history.',
        prerequisites: [
            'GitHub repository (public: free, private: requires GitHub Advanced Security)',
            'Secret scanning enabled: Settings → Code security → Secret scanning',
            'GitHub token with security_events scope for API access',
        ],
        saasExportSteps: [
            'Ensure Secret Scanning is enabled: Settings → Code security → Secret scanning.',
            'View current alerts in the Security tab → Secret scanning alerts.',
            'Export alerts via the REST API: GET /repos/{owner}/{repo}/secret-scanning/alerts',
            'Use the gh CLI: gh api /repos/{owner}/{repo}/secret-scanning/alerts > secret-scanning-alerts.json',
            'Upload the exported alerts to Vulnesis.',
        ],
        saasExportCommand: `# Export all open secret scanning alerts
gh api "/repos/{owner}/{repo}/secret-scanning/alerts?state=open&per_page=100" \
  > secret-scanning-alerts.json

# Upload to Vulnesis
vulnesis upload --file secret-scanning-alerts.json`,
        ciSnippet: `- name: Export GitHub Secret Scanning alerts
  run: |
    gh api "/repos/\${{ github.repository }}/secret-scanning/alerts?state=open&per_page=100" \
      > secret-scanning-alerts.json
  env:
    GH_TOKEN: \${{ secrets.GITHUB_TOKEN }}

- name: Upload to Vulnesis
  run: vulnesis upload --file secret-scanning-alerts.json`,
        troubleshooting: [
            { title: 'API returns 404', solution: 'Secret scanning must be enabled for the repository. For private repos, GitHub Advanced Security is required. Verify the token has security_events read permission.' },
            { title: 'Pattern not detected', solution: 'GitHub Secret Scanning uses partner-provided patterns. Custom patterns can be added in Settings → Code security → Secret scanning → Custom patterns. For broader entropy-based scanning, supplement with ggshield or Gitleaks.' },
        ],
    },

    {
        name: 'Semgrep Secrets',
        slug: 'semgrep-secrets',
        iconSlug: 'semgrep',
        type: 'cli',
        language: 'Python, JavaScript, Go, Java, and 30+ languages',
        formats: ['SARIF', 'JSON'],
        tagline: 'Detect hardcoded secrets in 35+ languages using Semgrep\'s p/secrets ruleset',
        description: 'Integrate Semgrep Secrets scanning with Vulnesis. Use Semgrep\'s p/secrets ruleset to detect API keys, tokens, passwords, and credentials hardcoded in source code.',
        keywords: 'Semgrep, secrets, API keys, credentials, SARIF, Vulnesis',
        docsUrl: 'https://semgrep.dev/docs/cli-reference',
        repoUrl: 'https://github.com/semgrep/semgrep',
        installMethod: 'uv',
        installCommand: `# Recommended - run without global install
uv run --with semgrep semgrep --version

# Install globally
pip install semgrep`,
        installNotes: 'Semgrep Secrets uses the same CLI as regular Semgrep SAST scanning, just with the <code>p/secrets</code> ruleset. No additional installation is needed. The ruleset is fetched from the Semgrep Registry on first run.',
        scanCommand: `uv run --with semgrep semgrep scan \
  --config p/secrets \
  --sarif \
  --sarif-output=semgrep-secrets.sarif .`,
        scanExplainer: 'The <code>--config p/secrets</code> flag fetches the Semgrep Secrets ruleset from the registry. This ruleset contains patterns for API keys (AWS, GitHub, Stripe, Slack, SendGrid), database connection strings, private keys, JWT secrets, and dozens of other credential types.',
        scanLanguage: 'bash',
        overview: 'Semgrep Secrets detects hardcoded credentials using pattern matching specific to each credential format, minimising false positives compared to entropy-only detectors. The <code>p/secrets</code> ruleset covers 100+ secret types and is maintained by the Semgrep team.',
        whatItDoes: 'Semgrep scans source code files for patterns matching known credential formats: AWS secret access keys (<code>AKIA...</code>), GitHub personal access tokens (<code>ghp_...</code>), Stripe live keys, Slack webhook URLs, and many more. Unlike Gitleaks or TruffleHog, Semgrep does not scan git history. It scans file contents at the current commit.',
        prerequisites: [
            'Python 3.9+ (for the CLI wrapper)',
            'Network access to fetch rules from the Semgrep Registry',
        ],
        sections: [
            {
                heading: 'Combining secrets and SAST scanning',
                body: 'Run secrets detection alongside SAST in a single scan.',
                code: `uv run --with semgrep semgrep scan \
  --config p/secrets \
  --config p/owasp-top-ten \
  --sarif --sarif-output=semgrep-full.sarif .`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Exclude test/fixture directories', code: `uv run --with semgrep semgrep scan --config p/secrets --exclude "tests/" --exclude "vendor/" --sarif --sarif-output=semgrep-secrets.sarif .` },
            { title: 'JSON output', code: `uv run --with semgrep semgrep scan --config p/secrets --json --json-output=semgrep-secrets.json .` },
        ],
        ciSnippet: `- name: Semgrep Secrets scan
  run: |
    pip install semgrep
    semgrep scan --config p/secrets --sarif --sarif-output=semgrep-secrets.sarif .

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: semgrep-secrets
    path: semgrep-secrets.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Too many false positives', solution: 'Add a .semgrepignore file to exclude test directories and fixture files. Semgrep respects .gitignore patterns by default.' },
            { title: 'Exit code 1 blocking CI', solution: 'Semgrep exits with code 1 when findings are found. Use || true to continue, or evaluate the exit code explicitly.' },
        ],
    },

    {
        name: 'Talisman',
        slug: 'talisman',
        iconSlug: 'talisman',
        type: 'cli',
        language: 'All languages (filename + content analysis)',
        formats: ['JSON'],
        tagline: 'Pre-commit and pre-push git hook that prevents secrets from ever being committed',
        description: 'Integrate Talisman with Vulnesis. Install Talisman as a git pre-commit or pre-push hook to prevent hardcoded secrets, private keys, and sensitive files from entering your repositories.',
        keywords: 'Talisman, ThoughtWorks, pre-commit, secrets, git hook, Vulnesis',
        docsUrl: 'https://github.com/thoughtworks/talisman',
        repoUrl: 'https://github.com/thoughtworks/talisman',
        installMethod: 'binary',
        installCommand: `# Install via script (adds to global git hooks directory)
bash -c "$(curl --silent https://raw.githubusercontent.com/thoughtworks/talisman/main/install.sh)"

# macOS with Homebrew
brew install talisman

# Install as pre-commit hook in current repo
talisman -g pre-commit`,
        installNotes: 'The install script adds Talisman to your global git hooks directory, applying it to all repositories on your machine. For per-repository installation, use <code>talisman -g pre-commit</code> inside the repository. The hook intercepts git commits before they complete.',
        scanCommand: `# Scan the full git history of the current repository
talisman --scan

# Scan with report to specific directory
talisman --scan --reportdirectory=/tmp/talisman-reports`,
        scanExplainer: 'The <code>--scan</code> flag performs a retroactive scan of the full git commit history. This differs from the hook mode which only checks new commits. The scan generates a report file in the current directory or specified <code>--reportdirectory</code>.',
        scanLanguage: 'bash',
        overview: 'Talisman is a ThoughtWorks open-source tool that acts as a git hook to prevent secrets from being committed. It validates changesets for suspicious content: high-entropy strings, suspicious filenames (<code>.pem</code>, <code>.key</code>, <code>id_rsa</code>), keyword patterns (password, secret, token), Base64-encoded content, and credit card numbers.',
        whatItDoes: 'Talisman checks every file in a commit changeset against multiple detection methods: <strong>filename analysis</strong> (dangerous extensions), <strong>entropy analysis</strong> (high-entropy strings), <strong>keyword detection</strong> (secret, password, token in file content), <strong>Base64 detection</strong> (encoded blobs), and <strong>credit card pattern matching</strong>.',
        prerequisites: [
            'Git 2.9+',
            'Bash shell (for installation script)',
        ],
        outputExplainer: 'Talisman writes a JSON report to the repository root (or <code>--reportdirectory</code>). The report lists each file that triggered a detector, with the type of detection and a suggested <code>.talismanrc</code> checksum entry for suppressing known false positives.',
        sections: [
            {
                heading: 'Ignoring false positives',
                body: 'Add a <code>.talismanrc</code> file to suppress known false positives. The checksum is computed by Talisman.',
                code: `# .talismanrc
fileignoreconfig:
  - filename: tests/fixtures/test_key.pem
    checksum: sha256:abc123def456...
    ignore_detectors:
      - filename
      - entropy`,
                codeLanguage: 'yaml',
            },
        ],
        advancedCommands: [
            { title: 'Interactive ignore configuration', code: `talisman --interactive` },
            { title: 'Calculate checksum for a file', code: `talisman --checksum=path/to/file.pem` },
        ],
        ciSnippet: `- name: Install Talisman
  run: |
    curl -L https://github.com/thoughtworks/talisman/releases/latest/download/talisman_linux_amd64 -o talisman
    chmod +x talisman && sudo mv talisman /usr/local/bin/

- name: Scan repository for secrets
  run: talisman --scan --reportdirectory=/tmp/talisman-report

- name: Upload to Vulnesis
  run: vulnesis upload --file /tmp/talisman-report/talisman_report.json`,
        troubleshooting: [
            { title: 'Hook blocks legitimate commits', solution: 'Run talisman --checksum=<filename> to get the checksum, then add it to .talismanrc with the appropriate ignore_detectors list. Use talisman --interactive for guided suppression.' },
            { title: 'install.sh fails on macOS', solution: 'Set INSTALL_LOCATION to a writable path: INSTALL_LOCATION=~/.talisman/bin bash -c "$(curl --silent ...install.sh)".' },
        ],
    },

    {
        name: 'Whispers',
        slug: 'whispers',
        iconSlug: 'whispers',
        type: 'cli',
        language: 'Python, YAML, JSON, HCL, INI, XML, and more',
        formats: ['JSON'],
        tagline: 'Hardcoded secret detector focused on structured configuration files with low false-positive rates',
        description: 'Integrate Whispers with Vulnesis. Scan source code and configuration files for hardcoded secrets including AWS keys, API tokens, passwords, and private keys with minimal false positives.',
        keywords: 'Whispers, secrets, hardcoded, YAML, JSON, Vulnesis',
        docsUrl: 'https://github.com/adeptex/whispers',
        repoUrl: 'https://github.com/adeptex/whispers',
        installMethod: 'uv',
        installCommand: `# Recommended - run without global install
uv run --with whispers whispers --version

# Install globally
pip install whispers`,
        installNotes: 'Whispers is a Python tool. The <code>uv run --with whispers</code> approach keeps your system clean. Whispers works entirely offline, no API calls to external services, making it suitable for air-gapped environments.',
        scanCommand: `# Basic scan with JSON output
uv run --with whispers whispers . \
  --output whispers.json

# Include static code analysis
uv run --with whispers whispers . \
  -a \
  --output whispers.json`,
        scanExplainer: 'The target can be a directory or a single file. By default, Whispers scans structured files (YAML, JSON, XML, INI, HCL) for key-value pairs where the value looks like a secret. The <code>-a</code> flag enables static code analysis in addition to structured file scanning.',
        scanLanguage: 'bash',
        overview: 'Whispers detects hardcoded secrets in structured configuration files and source code by analysing key-value pairs and string literals against a library of patterns. It specialises in configuration files (YAML, JSON, XML, INI, HCL, .env) where secrets are most commonly hardcoded by accident.',
        whatItDoes: 'Whispers analyses files and extracts all key-value pairs and string literals, then evaluates each value against its rule library: AWS access keys and secrets, API tokens, authentication credentials, private keys, webhook URLs, database connection strings, and infrastructure passwords.',
        prerequisites: [
            'Python 3.8+',
            'Source code or configuration files to scan',
        ],
        advancedCommands: [
            { title: 'Only Critical and High severity', code: `uv run --with whispers whispers . -s Critical High --output whispers.json` },
            { title: 'Use custom config', code: `uv run --with whispers whispers . --config .whispers.yaml --output whispers.json` },
        ],
        ciSnippet: `- name: Scan for hardcoded secrets
  run: |
    pip install whispers
    whispers . -a --output whispers.json

- name: Upload to Vulnesis
  run: vulnesis upload --file whispers.json`,
        troubleshooting: [
            { title: 'Too many false positives', solution: 'Use --xrules to exclude noisy rule IDs, or -s to limit to higher severity levels. Add a .whispers.yaml config file with an exclude section for known false positives.' },
            { title: 'Binary files causing errors', solution: 'Exclude binary formats: exclude: [{file: "*.png"}, {file: "*.jar"}, {file: "*.exe"}] in .whispers.yaml.' },
        ],
    },

    {
        name: 'CredScan',
        slug: 'credscan',
        iconSlug: 'microsoft',
        type: 'saas',
        formats: ['SARIF', 'JSON'],
        tagline: 'Microsoft Credential Scanner: built into Microsoft Security DevOps (MSDO)',
        description: 'Integrate CredScan with Vulnesis. CredScan is available via the Microsoft Security DevOps (MSDO) GitHub Action, which produces SARIF output for upload to Vulnesis.',
        keywords: 'CredScan, Microsoft, secrets, credentials, SARIF, MSDO, Vulnesis',
        docsUrl: 'https://learn.microsoft.com/en-us/azure/defender-for-cloud/defender-for-devops-introduction',
        overview: 'CredScan (Credential Scanner) is Microsoft\'s secret detection tool, originally designed for internal use and now available as part of the Microsoft Security DevOps (MSDO) GitHub Action. It detects hardcoded credentials, API keys, connection strings, and other sensitive information in source code and configuration files. CredScan runs automatically when MSDO\'s "code" scan category is enabled.',
        whatItDoes: 'CredScan analyses source code and configuration files for high-confidence credential patterns. It is particularly effective at detecting Azure connection strings, SQL connection strings, and Microsoft-ecosystem secrets. Results are exported in SARIF format via the MSDO action for GitHub Code Scanning integration and Vulnesis upload.',
        prerequisites: [
            'GitHub Actions (or Azure DevOps)',
            'Microsoft Security DevOps action configured',
        ],
        saasExportSteps: [
            'Add the Microsoft Security DevOps action to your GitHub Actions workflow.',
            'Set categories: "code" to enable CredScan.',
            'The action generates a SARIF report automatically.',
            'Upload the SARIF file to Vulnesis.',
        ],
        saasExportCommand: `# GitHub Actions workflow using MSDO (includes CredScan)
- name: Run Microsoft Security DevOps
  uses: microsoft/security-devops-action@v1
  id: msdo
  with:
    categories: 'code,secrets'

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: credscan
    path: \${{ steps.msdo.outputs.sarifFile }}
    if-no-files-found: warn`,
        ciSnippet: `- uses: actions/checkout@v5

- name: Run MSDO (includes CredScan)
  uses: microsoft/security-devops-action@v1
  id: msdo
  with:
    categories: 'code,secrets'

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: microsoft-security-devops
    path: \${{ steps.msdo.outputs.sarifFile }}
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'SARIF not generated', solution: 'The microsoft/security-devops-action requires permissions: security-events: write in the workflow job. Add this permission block to your workflow YAML.' },
        ],
    },

    {
        name: 'Betterleaks',
        slug: 'betterleaks',
        iconSlug: 'go',
        type: 'cli',
        language: 'All languages (regex + entropy)',
        formats: ['SARIF', 'JSON', 'CSV'],
        tagline: 'High-recall secret scanner from the Gitleaks author, built for speed, configurability, and token validation',
        description: 'Integrate Betterleaks with Vulnesis. Scan git repositories, files, and stdin for leaked secrets using regex patterns combined with entropy analysis. Export findings as SARIF.',
        keywords: 'Betterleaks, Gitleaks, secrets, SARIF, Go, Vulnesis',
        docsUrl: 'https://betterleaks.com',
        repoUrl: 'https://github.com/betterleaks/betterleaks',
        installMethod: 'binary',
        installCommand: `# Homebrew (macOS/Linux)
brew install betterleaks

# Binary download from releases
curl -L https://github.com/betterleaks/betterleaks/releases/latest/download/betterleaks_Linux_x86_64.tar.gz | tar xz
sudo mv betterleaks /usr/local/bin/`,
        installNotes: 'Betterleaks is a Go binary by Zach Rice, the author of Gitleaks. It is a drop-in replacement for Gitleaks, existing Gitleaks configs work without modification. The binary is self-contained with no runtime dependencies.',
        scanCommand: `# Scan git repository with SARIF output
betterleaks git \
  -f sarif \
  -r betterleaks.sarif \
  .`,
        scanExplainer: 'The <code>git</code> subcommand scans the full git commit history. <code>-f sarif</code> sets the output format to SARIF v2.1.0. <code>-r</code> specifies the output file. Betterleaks combines regex pattern matching with entropy analysis and optional live-API token validation (<code>--validation</code>) to confirm whether discovered secrets are active.',
        scanLanguage: 'bash',
        overview: 'Betterleaks is a drop-in successor to Gitleaks by the same author (Zach Rice). It addresses Gitleaks\' known limitations with higher recall on modern token formats, better archive file scanning, token validation against live APIs, and improved configurability. Existing Gitleaks TOML config files work without modification.',
        whatItDoes: 'Betterleaks scans git commit history, file trees, and stdin for secrets using regex patterns and entropy scoring. Rules are TOML-based with fields for regex, entropy threshold, and secretGroup. Optional live validation confirms whether discovered tokens are currently active, eliminating false positives from revoked or test credentials.',
        prerequisites: [
            'Git (for git scanning mode)',
            'No runtime dependencies for pre-built binary',
        ],
        sections: [
            {
                heading: 'Migrating from Gitleaks',
                body: 'Betterleaks is designed as a drop-in replacement. Existing Gitleaks configuration files work without modification.',
                code: `# Gitleaks command
gitleaks detect --report-format sarif --report-path gitleaks.sarif

# Equivalent Betterleaks command
betterleaks git -f sarif -r betterleaks.sarif .

# Using existing Gitleaks config
betterleaks git -f sarif -r betterleaks.sarif --config .gitleaks.toml .`,
                codeLanguage: 'bash',
            },
            {
                heading: 'Baseline comparison',
                body: 'Use a baseline file to suppress previously known secrets and only report new findings.',
                code: `# Create baseline from current findings
betterleaks git -f json -r baseline.json .

# Future runs: only report new secrets
betterleaks git -f sarif -r betterleaks.sarif --baseline-path baseline.json .`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Token validation (confirm active secrets)', code: `betterleaks git -f sarif -r betterleaks.sarif --validation .` },
            { title: 'Redact secret values in output', code: `betterleaks git -f sarif -r betterleaks.sarif --redact 100 .` },
        ],
        ciSnippet: `- name: Betterleaks secret scan
  run: |
    curl -L https://github.com/betterleaks/betterleaks/releases/latest/download/betterleaks_Linux_x86_64.tar.gz | tar xz
    sudo mv betterleaks /usr/local/bin/
    betterleaks git -f sarif -r betterleaks.sarif .

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: betterleaks
    path: betterleaks.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Historical commits I cannot change', solution: 'Use --baseline-path to create a baseline of existing findings, then only report new secrets. For rotated historical secrets, this keeps CI clean while still catching new leaks.' },
            { title: 'High false-positive rate on test files', solution: 'Add an allowlist in a TOML config: [[allowlists]] paths = ["tests/*", "fixtures/*"]. Use stopwords to exclude known-safe strings: stopwords = ["EXAMPLE", "PLACEHOLDER", "YOUR_KEY_HERE"].' },
        ],
    },

    // ── Network & Vulnerability Scanners ───────────────────────────────


    {
        name: 'Nessus (Tenable)',
        slug: 'nessus',
        iconSlug: 'tenable',
        type: 'saas',
        formats: ['JSON', 'XML', 'CSV'],
        tagline: 'Industry-leading vulnerability scanner with REST API export',
        description: 'Integrate Nessus with Vulnesis. Export scan results via the Tenable Nessus REST API and upload JSON findings for centralised vulnerability management.',
        keywords: 'Nessus, Tenable, vulnerability scanner, CVE, network security, JSON, Vulnesis',
        docsUrl: 'https://developer.tenable.com/reference/navigate',
        overview: 'Nessus, by Tenable, is the most widely deployed vulnerability scanner with over 59,000 CVE checks. It performs network-based vulnerability assessment against hosts, identifying unpatched software, misconfigurations, weak credentials, and compliance violations. The REST API provides comprehensive export capabilities.',
        whatItDoes: 'Nessus sends network probes to target hosts and analyses responses to identify vulnerabilities. Each finding maps to a Nessus Plugin ID, CVE, and CVSS score. Export formats include <code>.nessus</code> (XML), HTML, PDF, and CSV. The REST API also provides JSON-formatted vulnerability data.',
        prerequisites: [
            'Nessus Professional or Tenable.io account',
            'API access key and secret key (from Nessus Settings → My Account → API Keys)',
            'A completed scan with results',
        ],
        saasExportSteps: [
            'Obtain Nessus API keys from Settings → My Account → API Keys.',
            'List scans to find your scan ID: GET /scans (authenticated with X-ApiKeys header).',
            'Initiate export: POST /scans/{scan_id}/export with format=nessus or format=csv.',
            'Poll for export readiness: GET /scans/{scan_id}/export/{file_id}/status.',
            'Download: GET /scans/{scan_id}/export/{file_id}/download.',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `NESSUS_URL="https://your-nessus-host:8834"
ACCESS_KEY="your-access-key"
SECRET_KEY="your-secret-key"
SCAN_ID="your-scan-id"

# Step 1: Initiate export
EXPORT_RESP=$(curl -s -X POST \
  "\${NESSUS_URL}/scans/\${SCAN_ID}/export" \
  -H "X-ApiKeys: accessKey=\${ACCESS_KEY}; secretKey=\${SECRET_KEY}" \
  -H "Content-Type: application/json" \
  -d '{"format": "nessus"}')
FILE_ID=$(echo \${EXPORT_RESP} | jq -r '.file')

# Step 2: Poll for readiness
while true; do
  STATUS=$(curl -s "\${NESSUS_URL}/scans/\${SCAN_ID}/export/\${FILE_ID}/status" \
    -H "X-ApiKeys: accessKey=\${ACCESS_KEY}; secretKey=\${SECRET_KEY}" | jq -r '.status')
  [ "\${STATUS}" = "ready" ] && break
  sleep 5
done

# Step 3: Download
curl -s -o nessus-scan.nessus \
  "\${NESSUS_URL}/scans/\${SCAN_ID}/export/\${FILE_ID}/download" \
  -H "X-ApiKeys: accessKey=\${ACCESS_KEY}; secretKey=\${SECRET_KEY}"

vulnesis upload --file nessus-scan.nessus`,
        troubleshooting: [
            { title: 'Authentication errors (403)', solution: 'Nessus API requires X-ApiKeys: accessKey=<key>; secretKey=<key> (note the semicolon separator). Generate keys under Settings → My Account → API Keys.' },
            { title: 'TLS certificate errors with self-signed Nessus', solution: 'Add -k to curl commands to skip certificate verification in dev environments.' },
        ],
    },

    {
        name: 'OpenVAS / Greenbone',
        slug: 'openvas',
        iconSlug: 'greenbone',
        type: 'cli',
        language: 'Network / Infrastructure',
        formats: ['XML', 'JSON'],
        tagline: 'Open-source vulnerability scanner with Docker-based deployment',
        description: 'Integrate OpenVAS (Greenbone Community Edition) with Vulnesis. Deploy via Docker, run scans, and export XML or JSON results for ingestion.',
        keywords: 'OpenVAS, Greenbone, GVM, vulnerability scanner, network security, XML, JSON, Vulnesis',
        docsUrl: 'https://greenbone.github.io/docs/',
        repoUrl: 'https://github.com/greenbone/openvas-scanner',
        installMethod: 'docker',
        installCommand: `# Deploy Greenbone Community Edition via Docker Compose
git clone https://github.com/greenbone/community-containers.git
cd community-containers
docker compose -f greenbone-community-edition.yml pull
docker compose -f greenbone-community-edition.yml up -d

# Access web UI at http://localhost:9392 (admin/admin default)`,
        installNotes: 'The Greenbone Community Edition (GCE) deploys as a Docker Compose stack including gvmd, ospd-openvas, PostgreSQL, and the vulnerability feed. First deployment requires downloading the vulnerability feed (~2GB) which can take 15–30 minutes.',
        scanCommand: `# Export report via gvm-cli
docker compose -f greenbone-community-edition.yml exec gvm-tools \
  gvm-cli socket --sockpath /run/gvmd/gvmd.sock --xml \
  "<get_reports report_id='YOUR-REPORT-UUID' filter='min_qod=70' format_id='c1645568-627a-11e3-a660-406186ea4fc5'/>" \
  > openvas-report.xml`,
        scanExplainer: '<code>gvm-cli</code> communicates with gvmd over the GMP (Greenbone Management Protocol) XML socket. The <code>format_id</code> for XML is <code>c1645568-627a-11e3-a660-406186ea4fc5</code>. Retrieve the report UUID from the gvmd database or web UI after a scan completes. The <code>min_qod=70</code> filter excludes low-quality findings.',
        scanLanguage: 'bash',
        overview: 'OpenVAS (Open Vulnerability Assessment System) is the scanning engine inside the Greenbone Vulnerability Management (GVM) framework. Greenbone Community Edition is the open-source version featuring the same NVT (Network Vulnerability Tests) feed used in enterprise products. It performs network-based vulnerability assessment using a library of 80,000+ test routines.',
        whatItDoes: 'OpenVAS/GVM runs authenticated and unauthenticated scans against network hosts, identifying vulnerabilities by CVE/CVSS score and Quality of Detection (QoD). Results are stored in the GVM PostgreSQL database and exportable in multiple formats including XML (native), PDF, HTML, and JSON.',
        prerequisites: [
            'Docker and Docker Compose (v2)',
            '8GB+ RAM and 20GB+ disk for the vulnerability feed',
            'Network access to scanning targets',
        ],
        advancedCommands: [
            { title: 'Export in JSON format (if configured)', code: `docker compose exec gvm-tools gvm-cli socket --sockpath /run/gvmd/gvmd.sock --xml "<get_reports report_id='UUID' format_id='a994b278-1f62-11e1-96ac-406186ea4fc5'/>" > report.json` },
        ],
        ciSnippet: `- name: Export OpenVAS report
  run: |
    docker compose exec gvm-tools gvm-cli socket \
      --sockpath /run/gvmd/gvmd.sock --xml \
      "<get_reports report_id='\$REPORT_UUID' format_id='c1645568-627a-11e3-a660-406186ea4fc5'/>" \
      > openvas.xml

- name: Upload to Vulnesis
  run: vulnesis upload --file openvas.xml`,
        troubleshooting: [
            { title: 'Feed sync takes too long', solution: 'First-time NVT sync downloads ~2GB. Check progress with docker compose logs -f greenbone-feed-sync. Subsequent syncs are incremental.' },
            { title: 'gvm-cli cannot connect to socket', solution: 'Check gvmd is running: docker compose ps. The socket path may be /run/gvmd/gvmd.sock or /var/run/gvmd/gvmd.sock depending on your deployment.' },
        ],
    },

    {
        name: 'Qualys VMDR',
        slug: 'qualys-vmdr',
        iconSlug: 'qualys',
        type: 'saas',
        language: 'Network / Infrastructure / Cloud',
        formats: ['JSON', 'XML'],
        tagline: 'Cloud vulnerability management with comprehensive API export',
        description: 'Integrate Qualys VMDR with Vulnesis. Export vulnerability detections via the Qualys API in JSON or XML format for centralised management.',
        keywords: 'Qualys, VMDR, vulnerability management, CVE, cloud security, API, JSON, Vulnesis',
        docsUrl: 'https://www.qualys.com/documentation/',
        overview: 'Qualys VMDR (Vulnerability Management, Detection and Response) is a cloud-native vulnerability management platform. It performs authenticated and unauthenticated network scans, agent-based assessments, and cloud infrastructure scanning. VMDR correlates CVE data with threat intelligence (EPSS, KEV, CVSS) to prioritise findings.',
        whatItDoes: 'VMDR detects vulnerabilities on network hosts, cloud workloads, containers, and endpoints. Each finding includes QID (Qualys ID), CVE IDs, CVSS base/temporal score, and severity (1-5). The Qualys API v2 exports detection data in XML; the newer API v3 supports JSON for SIEM and vulnerability management platforms.',
        prerequisites: [
            'Qualys account with VMDR module access',
            'API credentials (username + password, or API token)',
            'Completed scan with detections',
        ],
        saasExportSteps: [
            'Authenticate to the Qualys API with your credentials.',
            'Use the Host Detection List API to export vulnerability detections.',
            'Filter by severity, QID range, or host group as needed.',
            'Upload the JSON/XML file to Vulnesis.',
        ],
        saasExportCommand: `# API v2: Export host detections as XML
curl -u "\${QUALYS_USER}:\${QUALYS_PASS}" \
  "https://qualysapi.qualys.com/api/2.0/fo/asset/host/vm/detection/" \
  -d "action=list&status=Active,New&severities=3,4,5&output_format=XML" \
  -o qualys-detections.xml

# Upload to Vulnesis
vulnesis upload --file qualys-detections.xml`,
        troubleshooting: [
            { title: 'API returns 401 Unauthorized', solution: 'Qualys API uses Basic Authentication. Your API credentials may differ from your web UI login. Enable API access in your Qualys subscription and check the correct API endpoint URL for your platform region (US1, US2, EU1, etc.).' },
            { title: 'Rate limiting (429)', solution: 'Qualys API has rate limits. Use pagination with num_hosts and id_min parameters. Add sleep between requests or use the Qualys Python SDK which handles rate limiting automatically.' },
        ],
    },

    {
        name: 'Rapid7 InsightVM',
        slug: 'rapid7-insightvm',
        iconSlug: 'rapid7',
        type: 'saas',
        language: 'Network / Infrastructure / Cloud',
        formats: ['JSON'],
        tagline: 'Cloud vulnerability management with GraphQL bulk export API',
        description: 'Integrate Rapid7 InsightVM with Vulnesis. Export vulnerability findings via the InsightVM REST API for centralised tracking.',
        keywords: 'Rapid7, InsightVM, vulnerability management, CVE, network security, API, JSON, Vulnesis',
        docsUrl: 'https://docs.rapid7.com/insightvm/',
        overview: 'Rapid7 InsightVM is a cloud-connected vulnerability management platform combining network scanning (via Nexpose engine), agent-based assessment, and cloud-native integrations. The REST API at <code>/api/3/</code> provides paginated JSON access to vulnerabilities, assets, and solutions.',
        whatItDoes: 'InsightVM identifies vulnerabilities by CVE and CVSS, correlates with exploit data from Metasploit and MITRE ATT&CK, and assigns a RealRisk score. The REST API provides JSON access to vulnerabilities, assets, and solutions. The Bulk Export API (2024+) uses GraphQL to export complete datasets in Parquet or JSON format.',
        prerequisites: [
            'Rapid7 InsightVM account',
            'API credentials (username + password for REST API)',
            'InsightVM URL (on-premise or cloud console URL)',
        ],
        saasExportSteps: [
            'Authenticate using Basic Auth (on-premise) or your Insight platform API key (cloud).',
            'Query vulnerabilities: GET /api/3/vulnerabilities to list all vulnerability definitions.',
            'Query asset vulnerabilities: GET /api/3/assets/{id}/vulnerabilities for findings per host.',
            'Paginate using page and size query parameters.',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Export vulnerabilities for all assets (paginated)
curl -u "\${R7_USER}:\${R7_PASS}" \
  "https://your-console:3780/api/3/vulnerabilities?page=0&size=500&sort=cvssV3Score,DESC" \
  -o insightvm-vulns.json

vulnesis upload --file insightvm-vulns.json`,
        troubleshooting: [
            { title: 'SSL certificate errors', solution: 'InsightVM on-premise uses a self-signed certificate. Add -k to curl to skip verification in dev, or export and install the InsightVM certificate.' },
            { title: 'Only first 500 records returned', solution: 'The REST API returns paginated results. Use page=N&size=500 to paginate. Check totalResources in the response to calculate total pages.' },
        ],
    },

    {
        name: 'Nmap',
        slug: 'nmap',
        iconSlug: 'nmap',
        type: 'cli',
        language: 'Network / Infrastructure',
        formats: ['XML', 'JSON'],
        tagline: 'The network scanner: discovers hosts, ports, services, and CVEs via NSE scripts',
        description: 'Integrate Nmap with Vulnesis. Scan networks for open ports and vulnerabilities using NSE scripts, then export XML results for ingestion into Vulnesis.',
        keywords: 'Nmap, network scanner, NSE, CVE, port scan, XML, Vulnesis',
        docsUrl: 'https://nmap.org/docs.html',
        repoUrl: 'https://github.com/nmap/nmap',
        installMethod: 'binary',
        installCommand: `# Ubuntu/Debian
sudo apt-get install nmap

# macOS
brew install nmap

# Verify
nmap --version`,
        installNotes: 'Nmap is available in virtually every Linux distribution\'s package manager. The NSE (Nmap Scripting Engine) vulnerability scripts (<code>vulners</code>, <code>vulscan</code>) require a separate CVE database or internet access to vulners.com.',
        scanCommand: `# Host discovery + service version + OS detection with XML output
nmap -sV -sC -O -oX nmap-results.xml 192.168.1.0/24

# Vulnerability scan using vulners NSE script
nmap -sV --script=vulners -oX nmap-vulns.xml 192.168.1.0/24`,
        scanExplainer: '<code>-oX</code> writes XML output to a file. <code>-sV</code> performs service version detection (required for vulnerability scripts). <code>--script=vulners</code> checks detected services against the vulners.com database. <code>-A</code> enables OS detection, version detection, script scanning, and traceroute.',
        scanLanguage: 'bash',
        overview: 'Nmap (Network Mapper) is the definitive open-source network discovery and security auditing tool. Its XML output (<code>-oX</code>) is the most widely supported format for integration with other tools. The Nmap Scripting Engine (NSE) extends Nmap with hundreds of scripts for service detection, vulnerability checks, brute-forcing, and network discovery.',
        whatItDoes: 'Nmap performs TCP/UDP port scanning, service version fingerprinting, OS detection, and script-based vulnerability detection. The XML output captures all discovered hosts, ports, services (name, product, version), OS matches, and NSE script results including vulnerability IDs and CVSS scores from the vulners database.',
        prerequisites: [
            'Root/sudo privileges for SYN scans (-sS) and OS detection (-O)',
            'Network access to scan targets',
            'For CVE scanning: internet access to vulners.com API',
        ],
        outputExplainer: 'Nmap XML (<code>-oX</code>) contains a root <code>&lt;nmaprun&gt;</code> element with scan metadata, followed by <code>&lt;host&gt;</code> elements for each discovered host. Each host has address, ports (with service version info), OS fingerprint matches, and NSE script output. The <code>vulners</code> script includes CVE IDs and CVSS scores.',
        sections: [
            {
                heading: 'Converting Nmap XML to JSON',
                body: 'Nmap\'s native output is XML. Use <code>python-libnmap</code> to convert to JSON for Vulnesis.',
                code: `# Install python-libnmap
pip install python-libnmap

# Convert Nmap XML to JSON
python3 -c "
from libnmap.parser import NmapParser
import json
report = NmapParser.parse_fromfile('nmap-results.xml')
findings = []
for host in report.hosts:
    for service in host.services:
        findings.append({
            'host': host.address,
            'port': service.port,
            'state': service.state,
            'service': service.service
        })
print(json.dumps(findings, indent=2))
" > nmap-results.json`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Output all formats simultaneously', code: `nmap -sV -oA nmap-results 10.0.0.0/24` },
            { title: 'Fast scan of top 1000 ports', code: `nmap -F -sV -oX nmap-fast.xml 10.0.0.0/24` },
        ],
        ciSnippet: `- name: Install Nmap
  run: sudo apt-get install -y nmap

- name: Run Nmap Scan
  run: nmap -sV --script=vulners -oX nmap-vulns.xml \${{ vars.SCAN_TARGET }}

- name: Upload to Vulnesis
  run: vulnesis upload --file nmap-vulns.xml`,
        troubleshooting: [
            { title: 'Permission denied for SYN scan (-sS)', solution: 'SYN scan and OS detection require root. Run with sudo. In CI, use TCP connect scan (-sT) which works without root.' },
            { title: 'vulners script shows no CVEs', solution: 'vulners requires accurate version detection. Run with -sV --version-intensity 7. Also ensure internet access to the vulners API endpoint.' },
        ],
    },

    {
        name: 'Nexpose',
        slug: 'nexpose',
        iconSlug: 'rapid7',
        type: 'saas',
        language: 'Network / Infrastructure',
        formats: ['XML'],
        tagline: 'Rapid7 on-premise vulnerability scanner with XML 2.0 export',
        description: 'Integrate Rapid7 Nexpose with Vulnesis. Export scan results as XML 2.0 via the Nexpose API or console for vulnerability management.',
        keywords: 'Nexpose, Rapid7, vulnerability scanner, network security, XML, CVE, Vulnesis',
        docsUrl: 'https://docs.rapid7.com/nexpose/',
        overview: 'Nexpose is Rapid7\'s on-premise vulnerability scanner, the scanning engine that also powers InsightVM. It performs authenticated network scanning against hosts, identifies CVEs and configuration issues, and scores findings using RealRisk. Nexpose is commonly used in air-gapped environments. The REST API at <code>/api/3/</code> provides the same JSON interface as InsightVM.',
        whatItDoes: 'Nexpose scans discovered assets, maps service versions to CVE databases, and generates risk-scored reports. The XML 2.0 export format is the standard integration format understood by most SIEMs and vulnerability management platforms. The <code>/api/3/</code> REST API provides JSON access.',
        prerequisites: [
            'Rapid7 Nexpose Security Console installed and licensed',
            'Network access to scanning targets',
            'API credentials',
        ],
        saasExportSteps: [
            'Navigate to Reports → Create Report.',
            'Select XML Export 2.0 as the report format.',
            'Configure scope and generate the report.',
            'Download and upload to Vulnesis.',
        ],
        saasExportCommand: `# REST API: Generate a report
curl -u "\${NEXPOSE_USER}:\${NEXPOSE_PASS}" -k \
  -X POST "https://your-console:3780/api/3/reports" \
  -H "Content-Type: application/json" \
  -d '{"format": "xml-export-v2","name": "Vulnesis Export","scope": {"sites": [1,2,3]}}' | jq -r '.id' > report_id.txt

REPORT_ID=$(cat report_id.txt)

# Generate and download
curl -u "\${NEXPOSE_USER}:\${NEXPOSE_PASS}" -k \
  -X POST "https://your-console:3780/api/3/reports/\${REPORT_ID}/generate"

curl -u "\${NEXPOSE_USER}:\${NEXPOSE_PASS}" -k \
  "https://your-console:3780/api/3/reports/\${REPORT_ID}/history/latest/output" \
  -o nexpose-report.xml

vulnesis upload --file nexpose-report.xml`,
        troubleshooting: [
            { title: 'Self-signed certificate errors', solution: 'Nexpose uses a self-signed certificate. Add -k to curl commands or import the Nexpose certificate into your trust store.' },
            { title: 'Report generation times out', solution: 'Large scopes take time to process. Use a specific site or asset group rather than the entire scan history. Poll the report history endpoint to check status.' },
        ],
    },

    {
        name: 'CrowdStrike Spotlight',
        slug: 'crowdstrike-spotlight',
        iconSlug: 'crowdstrike',
        type: 'saas',
        formats: ['JSON'],
        tagline: 'Agentless vulnerability management from CrowdStrike Falcon platform',
        description: 'Integrate CrowdStrike Spotlight with Vulnesis. Export vulnerability findings via the CrowdStrike Falcon API for centralised management.',
        keywords: 'CrowdStrike, Spotlight, Falcon, vulnerability management, API, JSON, Vulnesis',
        docsUrl: 'https://falcon.crowdstrike.com/documentation/98/spotlight-apis',
        overview: 'CrowdStrike Spotlight is the vulnerability management component of the CrowdStrike Falcon platform. It uses the Falcon sensor (already deployed for EDR) to collect vulnerability data without requiring a separate scanner, identifying CVEs on Windows, Linux, and macOS endpoints in real time.',
        whatItDoes: 'Spotlight correlates endpoint software inventory with the CrowdStrike vulnerability database to identify CVEs on managed hosts. Findings include CVE IDs, CVSS scores, affected software, and remediation guidance. The Falcon API provides programmatic access to vulnerability findings for SIEM and vulnerability management platform integration.',
        saasExportSteps: [
            'Ensure CrowdStrike Spotlight is enabled in your Falcon subscription.',
            'Create an API client in the Falcon console with spotlight:read scope.',
            'Query vulnerabilities: GET https://api.crowdstrike.com/spotlight/combined/vulnerabilities/v1',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Get access token
TOKEN=$(curl -s -X POST "https://api.crowdstrike.com/oauth2/token" \
  -d "client_id=\${CS_CLIENT_ID}&client_secret=\${CS_CLIENT_SECRET}" \
  | jq -r '.access_token')

# Export vulnerabilities
curl -s "https://api.crowdstrike.com/spotlight/combined/vulnerabilities/v1?filter=status:'open'" \
  -H "Authorization: Bearer \${TOKEN}" | jq '.resources' > spotlight-vulns.json

vulnesis upload --file spotlight-vulns.json`,
        troubleshooting: [
            { title: 'Access denied for Spotlight APIs', solution: 'Ensure your API client has the spotlight:read OAuth2 scope. API clients are created in the Falcon console under Support → API Clients & Keys.' },
        ],
    },

    {
        name: 'Pentest-Tools.com',
        slug: 'pentest-tools',
        iconSlug: 'pentesttools',
        type: 'saas',
        language: 'Network / Web Application',
        formats: ['JSON'],
        tagline: 'Online pentest toolkit with REST API and JSON export',
        description: 'Integrate Pentest-Tools.com with Vulnesis. Export scan results as JSON via the Pentest-Tools REST API for centralised vulnerability tracking.',
        keywords: 'Pentest-Tools.com, penetration testing, vulnerability scanner, web app, API, JSON, Vulnesis',
        docsUrl: 'https://pentest-tools.com/docs/api-reference',
        overview: 'Pentest-Tools.com is a cloud-based penetration testing toolkit offering a suite of network, web application, and infrastructure scanning tools accessible via web interface and REST API. Results can be exported in JSON, CSV, XLSX, PDF, and DOCX formats.',
        whatItDoes: 'Pentest-Tools.com runs scanning tasks on specified targets and returns structured findings. Each finding includes title, severity (critical/high/medium/low/info), affected target, detail text, and recommendation. The REST API v2 allows creating scans, polling for completion, and downloading results in JSON.',
        prerequisites: [
            'Pentest-Tools.com account with API access',
            'API key from account settings',
        ],
        saasExportSteps: [
            'Generate an API key from your account settings.',
            'Create a scan via POST /api/v2/scans with tool ID and target.',
            'Poll for completion: GET /api/v2/scans/{scan_id}.',
            'Download JSON output: GET /api/v2/scans/{scan_id}/output.',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `PT_API_KEY="your-api-key"
PT_BASE="https://pentest-tools.com/api/v2"

# Create a scan (tool_id 170 = Website Scanner)
SCAN_ID=$(curl -s -X POST "\${PT_BASE}/scans" \
  -H "Authorization: Bearer \${PT_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{"tool_id": 170, "target": "https://example.com", "options": {}}' \
  | jq -r '.data.scan_id')

# Poll until complete
while true; do
  STATUS=$(curl -s "\${PT_BASE}/scans/\${SCAN_ID}" \
    -H "Authorization: Bearer \${PT_API_KEY}" | jq -r '.data.status')
  [ "\${STATUS}" = "finished" ] && break
  sleep 30
done

# Download results
curl -s "\${PT_BASE}/scans/\${SCAN_ID}/output" \
  -H "Authorization: Bearer \${PT_API_KEY}" -o pentest-tools-results.json

vulnesis upload --file pentest-tools-results.json`,
        troubleshooting: [
            { title: '403 or scan creation fails', solution: 'Verify your API key is active and your plan supports API access. The API is available on Pro and Agency plans. Check the tool_id is valid for your subscription.' },
            { title: 'Scan stays in running state', solution: 'Large target ranges or slow-responding hosts increase scan duration. Poll with longer intervals (60s). Check if the target is reachable from Pentest-Tools servers.' },
        ],
    },

    {
        name: 'Intruder',
        slug: 'intruder-io',
        iconSlug: 'intruder',
        type: 'saas',
        language: 'Network / Web Application',
        formats: ['JSON'],
        tagline: 'Automated vulnerability scanning SaaS with API-first design',
        description: 'Integrate Intruder with Vulnesis. Export vulnerability findings via the Intruder REST API for centralised tracking and prioritisation.',
        keywords: 'Intruder, vulnerability scanner, web application, network, API, JSON, Vulnesis',
        docsUrl: 'https://www.intruder.io/developers',
        overview: 'Intruder is a cloud-based automated vulnerability scanning platform that continuously monitors internet-facing assets for exposures including network vulnerabilities, web application issues (OWASP Top 10), and infrastructure misconfigurations. The REST API provides programmatic access to scan results for Vulnesis integration.',
        whatItDoes: 'Intruder runs recurring scans against registered targets and notifies teams when new vulnerabilities are detected. Findings are structured JSON objects with severity, CVE IDs, CVSS scores, and affected target/port information. The API supports pagination, severity filtering, and date range queries.',
        prerequisites: [
            'Intruder account (Essential, Pro, or Vanguard plan)',
            'API key from Settings → Developers → API keys',
        ],
        saasExportSteps: [
            'Retrieve your API key from Settings → Developers → API keys.',
            'List issues: GET https://api.intruder.io/v1/issues?status=open (paginated).',
            'Filter by severity: ?severity=critical,high for urgent findings.',
            'Export and upload to Vulnesis.',
        ],
        saasExportCommand: `INTRUDER_API_KEY="your-api-key"

# Export open issues
curl -X GET \
  "https://api.intruder.io/v1/issues?status=open&severity=critical,high" \
  -H "Authorization: Bearer \${INTRUDER_API_KEY}" \
  -H "Accept: application/json" \
  -o intruder-issues.json

vulnesis upload --file intruder-issues.json`,
        ciSnippet: `- name: Export Intruder findings
  env:
    INTRUDER_TOKEN: \${{ secrets.INTRUDER_API_KEY }}
  run: |
    curl -X GET "https://api.intruder.io/v1/issues?status=open" \
      -H "Authorization: Bearer \$INTRUDER_TOKEN" \
      -H "Accept: application/json" > intruder-issues.json

- name: Upload to Vulnesis
  run: vulnesis upload --file intruder-issues.json`,
        troubleshooting: [
            { title: '401 Unauthorized', solution: 'Ensure the API key is correct and prefixed with Bearer in the Authorization header. Keys are found under Settings → Developers → API Keys.' },
            { title: 'Pagination truncates results', solution: 'The Intruder API returns paginated results. Follow the next link in the response to retrieve all pages. Use Python with requests to handle pagination automatically.' },
        ],
    },

    {
        name: 'Shodan',
        slug: 'shodan',
        iconSlug: 'shodan',
        type: 'saas',
        language: 'Network / Internet',
        formats: ['JSON'],
        tagline: 'Internet-wide scan data with CLI API access and JSON export',
        description: 'Integrate Shodan with Vulnesis. Download internet exposure data for your assets via the Shodan CLI and upload JSON results for attack surface monitoring.',
        keywords: 'Shodan, internet scanner, attack surface, exposure, JSON, API, Vulnesis',
        docsUrl: 'https://cli.shodan.io/',
        overview: 'Shodan is a search engine for internet-connected devices. It continuously scans the entire public internet and indexes service banners and responses. Security teams use Shodan to discover their organisation\'s internet-exposed assets, identify unintended exposures, and monitor the attack surface from an adversary\'s perspective.',
        whatItDoes: 'The Shodan CLI (<code>pip install shodan</code>) allows querying and downloading scan data as newline-delimited JSON. Each JSON record is a service banner containing the IP, port, protocol, service banner text, SSL certificate details, HTTP headers, and any identified CVEs. The <code>shodan download</code> command saves results as gzipped NDJSON files.',
        prerequisites: [
            'Shodan account with API key',
            'Shodan CLI: pip install shodan',
            'shodan init <API_KEY> to configure the CLI',
            'Paid Shodan plan for bulk download',
        ],
        saasExportSteps: [
            'Install and configure Shodan CLI: pip install shodan && shodan init YOUR_API_KEY',
            'Search for your assets: shodan search "org:Your Company"',
            'Download results: shodan download results.json.gz "org:Your Company"',
            'Parse: shodan parse results.json.gz --fields ip_str,port,vulns > shodan-findings.csv',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Install and configure Shodan CLI
pip install shodan
shodan init \${SHODAN_API_KEY}

# Download internet exposure data for your org
shodan download --limit -1 my-org.json.gz "org:'Your Company Name'"

# Extract CVEs from gzipped NDJSON
python3 -c "
import gzip, json, sys
findings = []
with gzip.open('my-org.json.gz', 'rt') as f:
    for line in f:
        host = json.loads(line)
        if 'vulns' in host:
            findings.append({'ip': host['ip_str'], 'port': host.get('port'), 'vulns': host['vulns']})
print(json.dumps(findings, indent=2))
" > shodan-vulns.json

vulnesis upload --file shodan-vulns.json`,
        troubleshooting: [
            { title: 'No download results (requires paid plan)', solution: 'The shodan download command requires a paid Shodan Membership. Free accounts can query but cannot download bulk data.' },
            { title: 'On-demand scan not returning results', solution: 'Shodan on-demand scans (shodan scan submit) require scan credits. Check progress with shodan scan status <SCAN_ID>. Scans take 5-20 minutes.' },
        ],
    },

    // ── Compilers, Linters & Code Quality ──────────────────────────────


    {
        name: 'LLVM / Clang Static Analyzer',
        slug: 'llvm-clang',
        iconSlug: 'llvm',
        type: 'cli',
        language: 'C / C++ / Objective-C',
        formats: ['SARIF'],
        tagline: 'Clang\'s built-in static analyzer with SARIF output via scan-build',
        description: 'Integrate the Clang Static Analyzer with Vulnesis. Use scan-build to find memory leaks, null dereferences, and security bugs in C/C++ code, then upload SARIF results.',
        keywords: 'Clang, LLVM, static analyzer, C, C++, SARIF, scan-build, Vulnesis',
        docsUrl: 'https://clang-analyzer.llvm.org/',
        repoUrl: 'https://github.com/llvm/llvm-project',
        installMethod: 'binary',
        installCommand: `# Ubuntu/Debian
sudo apt-get install clang clang-tools

# macOS via Homebrew
brew install llvm

# Verify scan-build is available
scan-build --help`,
        installNotes: 'The Clang Static Analyzer is part of the LLVM/Clang toolchain and included in most distribution packages. <code>scan-build</code> is the analysis driver: it intercepts compiler invocations in your build and runs the analyzer. The <code>-sarif</code> flag was added in clang-tools 10.',
        scanCommand: `scan-build -sarif -o sarif-results make`,
        scanExplainer: '<code>scan-build -sarif</code> runs your build command under the analyzer and writes SARIF files to a subdirectory inside <code>-o sarif-results</code>. Each translation unit produces a separate SARIF file. Merge them for a single Vulnesis upload.',
        scanLanguage: 'bash',
        overview: 'The Clang Static Analyzer is a production-quality source code analysis tool for C, C++, and Objective-C. It performs <strong>path-sensitive</strong> analysis, tracking the possible states of a program along each execution path to find bugs that require specific conditions to trigger. This means fewer false positives than simple pattern-matching tools, but longer analysis time.',
        whatItDoes: 'Clang\'s analyzer finds null pointer dereferences, use-after-free bugs, memory leaks, division by zero, dead code, and security-relevant issues like unchecked buffer sizes. The <code>-sarif</code> flag to <code>scan-build</code> produces SARIF v2.1.0 output. The analyzer is also accessible via <code>clang --analyze</code> directly.',
        prerequisites: [
            'Clang 10+ (for -sarif flag in scan-build)',
            'A compilable C/C++ project with a build system (make, cmake, etc.)',
        ],
        outputExplainer: 'Clang Static Analyzer SARIF output uses checker IDs as rule IDs (e.g., <code>core.NullDereference</code>, <code>alpha.security.taint.TaintPropagation</code>). Each result includes the file path, line/column, a message, and optionally a path note showing the sequence of steps that led to the bug.',
        sections: [
            {
                heading: 'Enabling additional security checkers',
                body: 'scan-build enables a default set of checkers. Additional security-focused checkers must be explicitly enabled.',
                code: `# List all available checkers
scan-build -list-checkers

# Enable security checkers
scan-build \
  -sarif -o sarif-results \
  -enable-checker security.insecureAPI.UncheckedReturn \
  -enable-checker alpha.security.MallocOverflow \
  -enable-checker alpha.security.taint.TaintPropagation \
  make`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Analyze CMake project', code: `mkdir build && cd build
scan-build -sarif -o ../sarif-results cmake ..
scan-build -sarif -o ../sarif-results cmake --build .` },
            { title: 'Use CodeChecker for aggregated results', code: `pip install codechecker
CodeChecker analyze ./compile_commands.json -o reports/
CodeChecker parse reports/ --export sarif -o clang-sa.sarif` },
        ],
        ciSnippet: `- name: Install Clang
  run: sudo apt-get install -y clang clang-tools

- name: Run Clang Static Analyzer
  run: scan-build -sarif -o sarif-results make

- name: Upload to Vulnesis
  run: |
    find sarif-results -name "*.sarif" -print0 | xargs -0 -I{} vulnesis upload --file {}`,
        troubleshooting: [
            { title: '-sarif flag not recognized', solution: 'The -sarif flag was added in LLVM 10. Check your version: scan-build --version. Upgrade: sudo apt-get install clang-14 clang-tools-14.' },
            { title: 'Multiple SARIF files in output directory', solution: 'scan-build creates one SARIF file per translation unit. Use CodeChecker to aggregate them, or merge files with jq: jq -s ".[0].runs = ([.[].runs] | add) | .[0]" sarif-results/**/*.sarif > merged.sarif' },
        ],
    },

    {
        name: 'GCC',
        slug: 'gcc-sarif',
        iconSlug: 'gcc',
        type: 'cli',
        language: 'C / C++ / Fortran',
        formats: ['SARIF'],
        tagline: 'GCC 13+ static analyzer with native SARIF diagnostic output',
        description: 'Integrate GCC static analysis with Vulnesis. Use GCC 13+ SARIF output to capture compiler warnings and -fanalyzer findings in a format Vulnesis can ingest.',
        keywords: 'GCC, C, C++, Fortran, static analysis, SARIF, fanalyzer, Vulnesis',
        docsUrl: 'https://gcc.gnu.org/onlinedocs/gcc/Static-Analyzer-Options.html',
        repoUrl: 'https://gcc.gnu.org/',
        installMethod: 'binary',
        installCommand: `# Ubuntu/Debian (GCC 13+)
sudo apt-get install gcc-13 g++-13

# macOS via Homebrew
brew install gcc

# Verify version (need 13+ for SARIF)
gcc --version`,
        installNotes: 'SARIF diagnostic output was added in GCC 13. The <code>-fanalyzer</code> flag enables the interprocedural static analyzer (GCC 10+, significantly improved in GCC 13+). Use <code>gcc-13</code> explicitly if the default <code>gcc</code> is older.',
        scanCommand: `# SARIF output to a file (named <source>.sarif automatically)
gcc-13 -fanalyzer -fdiagnostics-format=sarif-file -Wall -Wextra myfile.c

# Or emit SARIF to stderr and redirect
gcc-13 -fanalyzer -fdiagnostics-format=sarif-stderr -Wall myfile.c 2> gcc.sarif`,
        scanExplainer: '<code>-fdiagnostics-format=sarif-file</code> writes a SARIF file named <code>&lt;source&gt;.sarif</code> alongside the source file. <code>-fanalyzer</code> enables GCC\'s interprocedural analyzer. <code>-Wall -Wextra</code> includes all compiler diagnostics (not just analyzer findings) in the SARIF output.',
        scanLanguage: 'bash',
        overview: 'GCC 13 introduced native SARIF output via <code>-fdiagnostics-format=sarif-file</code> and <code>-fdiagnostics-format=sarif-stderr</code>. The SARIF output captures all GCC diagnostics, compiler warnings, errors, and findings from the <code>-fanalyzer</code> static analysis pass. This makes GCC itself a SAST tool: compile your code with analysis flags and get structured output that Vulnesis can ingest.',
        whatItDoes: 'The <code>-fanalyzer</code> flag enables GCC\'s interprocedural, path-sensitive static analyzer. In GCC 13 it includes: <code>-Wanalyzer-null-dereference</code>, <code>-Wanalyzer-malloc-leak</code>, <code>-Wanalyzer-use-after-free</code>, <code>-Wanalyzer-use-of-uninitialized-value</code>, and taint-tracking checks. SARIF output aggregates these with standard compiler warnings.',
        prerequisites: [
            'GCC 13+ (for SARIF output support)',
            'Compilable C/C++ source code',
        ],
        sections: [
            {
                heading: 'Scanning a multi-file C project',
                body: 'For projects with multiple source files, compile each file with <code>-fanalyzer</code> and collect all SARIF outputs.',
                code: `# Compile all .c files with analyzer + SARIF output
find src/ -name "*.c" | while read f; do
    gcc-13 -fanalyzer -fdiagnostics-format=sarif-file -Wall -c "$f" \
      -I include/ 2>/dev/null || true
done

# Merge all .sarif files into one (requires jq)
jq -s '{
  "version": "2.1.0",
  "runs": [.[].runs[0]]
}' src/*.sarif > gcc.sarif`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Suppress SARIF whitespace (compact output)', code: `gcc-13 -fanalyzer -fdiagnostics-format=sarif-file -fno-diagnostics-json-formatting myfile.c` },
        ],
        ciSnippet: `- name: Install GCC 13
  run: sudo apt-get install -y gcc-13

- name: Run GCC Static Analyzer
  run: |
    find src/ -name "*.c" | xargs -I{} gcc-13 \
      -fanalyzer -fdiagnostics-format=sarif-file \
      -Wall -c {} -I include/ 2>/dev/null || true

- name: Upload to Vulnesis
  run: |
    for f in src/*.sarif; do vulnesis upload --file "$f"; done`,
        troubleshooting: [
            { title: '-fdiagnostics-format=sarif-file not recognized', solution: 'This flag requires GCC 13+. Check your version: gcc --version. Install GCC 13: sudo apt-get install gcc-13. Use gcc-13 explicitly.' },
            { title: 'Analyzer is too slow', solution: 'Add -Wno-analyzer-too-complex to skip functions that exceed the analysis budget. Use -fanalyzer-call-summaries (GCC 13+) to speed up interprocedural analysis.' },
        ],
    },

    {
        name: 'CMake SARIF',
        slug: 'cmake-sarif',
        iconSlug: 'cmake',
        type: 'cli',
        language: 'C / C++ (CMake builds)',
        formats: ['SARIF'],
        tagline: 'SARIF output from CMake build warnings and static analysis via cmake-sarif-convert',
        description: 'Integrate CMake build analysis with Vulnesis. Convert CMake build output warnings to SARIF format and upload to Vulnesis for C/C++ build-time security analysis.',
        keywords: 'CMake, C, C++, SARIF, build warnings, static analysis, Vulnesis',
        docsUrl: 'https://cmake.org/documentation/',
        overview: 'CMake itself does not produce SARIF, but build warnings from compilers invoked by CMake can be converted to SARIF using tools like the MITRE SAF CLI or custom converters. This enables tracking of compiler warnings (potential security issues like buffer overflows, unused variables, etc.) in Vulnesis alongside other security findings.',
        whatItDoes: 'By capturing CMake build output and converting compiler warnings to SARIF format, you can track build-time security-relevant warnings (enabled with -Wall -Wextra -Wsecurity flags) in Vulnesis. This complements dedicated static analysis tools like Clang Static Analyzer or GCC -fanalyzer.',
        prerequisites: [
            'CMake project configured and buildable',
            'GCC or Clang with warning flags enabled',
            'SARIF conversion tool (GCC 13+ -fdiagnostics-format=sarif-file, or clang-tidy --export-fixes)',
        ],
        scanCommand: `# Use GCC 13+ SARIF output directly
cmake -B build -DCMAKE_C_FLAGS="-Wall -Wextra -fdiagnostics-format=sarif-file"
cmake --build build 2>&1 || true
# GCC writes .sarif files alongside source files

# Or use clang-tidy with SARIF output
cmake -B build -DCMAKE_EXPORT_COMPILE_COMMANDS=ON
clang-tidy -p build src/*.cpp --export-fixes=tidy-fixes.yaml`,
        scanLanguage: 'bash',
        installMethod: 'binary',
        installCommand: `# Use GCC 13+ (has native SARIF output)
sudo apt-get install gcc-13

# Or use Clang/LLVM static analysis
sudo apt-get install clang clang-tidy`,
        advancedCommands: [
            { title: 'Run scan-build for static analysis SARIF', code: `scan-build -sarif -o sarif-results cmake --build build/` },
        ],
        ciSnippet: `- name: Build with GCC SARIF output
  run: |
    cmake -B build -DCMAKE_C_FLAGS="-Wall -Wextra -fdiagnostics-format=sarif-file"
    cmake --build build 2>&1 || true
    find . -name "*.sarif" -exec cat {} + > cmake-warnings.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: cmake-sarif
    path: cmake-warnings.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'No SARIF files generated', solution: 'GCC SARIF output requires GCC 13+. Check your version: gcc --version. Use -fdiagnostics-format=sarif-file flag. Without GCC 13+, use scan-build (Clang) which supports -sarif flag.' },
        ],
    },
    {
        name: 'golangci-lint',
        slug: 'golangci-lint',
        iconSlug: 'go',
        type: 'cli',
        formats: ['SARIF'],
        tagline: 'Go meta-linter aggregating 100+ linters with SARIF output',
        description: 'Integrate golangci-lint with Vulnesis. Run 100+ Go linters in parallel with native SARIF output for centralized vulnerability management.',
        keywords: 'golangci-lint, Go, linter, SARIF, meta-linter, Vulnesis',
        docsUrl: 'https://golangci-lint.run/',
        repoUrl: 'https://github.com/golangci/golangci-lint',
        installMethod: 'go',
        installCommand: 'go install github.com/golangci/golangci-lint/cmd/golangci-lint@latest',
        scanCommand: 'golangci-lint run --output.sarif.path=golangci-lint.sarif',
        scanLanguage: 'bash',
        overview: 'golangci-lint is the standard Go meta-linter that runs 100+ linters in parallel including GoSec, staticcheck, and revive. v2 supports SARIF output via <code>--output.sarif.path</code>.',
        whatItDoes: 'golangci-lint orchestrates dozens of Go analysis tools in a single run, type checking, security analysis, code quality, and performance. In v2, use <code>--output.sarif.path=file.sarif</code> (the old <code>--out-format</code> flag was removed).',
        advancedCommands: [
            { title: 'v1 syntax (older versions)', code: 'golangci-lint run --out-format sarif > golangci-lint.sarif' },
            { title: 'Config file (.golangci.yml)', code: `# .golangci.yml
output:
  sarif:
    path: ./golangci-lint.sarif
    path-mode: abs` },
            { title: 'Enable specific linters', code: 'golangci-lint run --enable gosec,govet,staticcheck --output.sarif.path=golangci-lint.sarif' },
        ],
        ciSnippet: `- name: Install golangci-lint
  run: go install github.com/golangci/golangci-lint/cmd/golangci-lint@latest
- name: Run golangci-lint
  run: golangci-lint run --output.sarif.path=golangci-lint.sarif
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: golangci-lint
    path: golangci-lint.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: '--out-format removed in v2', solution: 'golangci-lint v2 replaced --out-format with --output.sarif.path. Use the new flag or a .golangci.yml config.' },
            { title: 'No output generated', solution: 'Ensure your code compiles. golangci-lint requires compilable Go code.' },
        ],
    },

    {
        name: 'Pylint',
        slug: 'pylint',
        iconSlug: 'python',
        type: 'cli',
        language: 'Python',
        formats: ['JSON'],
        tagline: 'The gold-standard Python linter with deep code analysis and JSON output',
        description: 'Integrate Pylint with Vulnesis. Run comprehensive Python code analysis covering style errors, logic bugs, and security anti-patterns, then upload the JSON report for centralised tracking.',
        keywords: 'Pylint, Python, linter, code quality, static analysis, JSON, Vulnesis',
        docsUrl: 'https://pylint.pycqa.org/en/latest/',
        repoUrl: 'https://github.com/pylint-dev/pylint',
        installMethod: 'uv',
        installCommand: `# Run without installing globally (recommended)
uv run --with pylint pylint --version

# Or install globally
pip install pylint`,
        installNotes: 'Pylint is a pure-Python tool maintained by PyCQA. The <code>uv run --with pylint</code> approach creates a temporary environment per scan. For CI, <code>pip install pylint</code> inside an ephemeral runner is equally fine.',
        scanCommand: `uv run --with pylint pylint --output-format=json:pylint.json --recursive=yes src/`,
        scanExplainer: 'The <code>--output-format=json:pylint.json</code> syntax writes JSON to a file while also printing the default text format to stdout, both happen simultaneously. Use <code>--recursive=yes</code> to descend into subdirectories automatically. Replace <code>src/</code> with your package name.',
        scanLanguage: 'bash',
        overview: 'Pylint is the most comprehensive Python linter, performing full AST analysis across five categories: errors (E), warnings (W), refactoring suggestions (R), convention violations (C), and fatal errors (F). Unlike flake8 which focuses on style, Pylint detects real bugs: undefined variables, wrong argument counts, invalid return types, and attribute access on objects that lack the attribute.',
        whatItDoes: 'Pylint assigns a numeric score out of 10 to your codebase and tracks it over time. Each message includes a category prefix (E, W, R, C, F) and a message ID (e.g., <code>E1101</code>, Module has no member, <code>W0611</code>, Unused import). The JSON output contains every finding with file path, line number, column, message ID, and symbol name.',
        prerequisites: [
            'Python 3.9+',
            'uv installed, or pip available',
        ],
        outputExplainer: 'Pylint JSON output is an array of message objects. Each has <code>type</code> (error/warning/refactor/convention), <code>module</code>, <code>line</code>, <code>column</code>, <code>path</code>, <code>message-id</code> (e.g., W0611), <code>symbol</code> (unused-import), and <code>message</code>. The <code>message-id</code> is the stable identifier for deduplication.',
        sections: [
            {
                heading: 'Configuring Pylint with pyproject.toml',
                body: 'Pylint reads configuration from <code>pyproject.toml</code>, <code>.pylintrc</code>, or <code>setup.cfg</code>.',
                code: `[tool.pylint.main]
recursive = true
ignore = ["migrations", "venv", ".venv"]

[tool.pylint.messages_control]
disable = [
    "C0114",  # missing-module-docstring
    "C0116",  # missing-function-docstring
    "R0903",  # too-few-public-methods
]

[tool.pylint.format]
max-line-length = 120`,
                codeLanguage: 'toml',
                codeFilename: 'pyproject.toml',
            },
        ],
        advancedCommands: [
            { title: 'Filter by minimum score threshold', code: `uv run --with pylint pylint --output-format=json:pylint.json --fail-under=8.0 --recursive=yes src/` },
            { title: 'Disable entire categories', code: `uv run --with pylint pylint --disable=C,R --output-format=json:pylint.json --recursive=yes src/` },
        ],
        ciSnippet: `- name: Run Pylint
  run: |
    pip install pylint
    pylint --output-format=json:pylint.json --recursive=yes src/

- name: Upload to Vulnesis
  run: vulnesis upload --file pylint.json`,
        troubleshooting: [
            { title: 'E1101: Module has no member (false positive)', solution: 'Pylint cannot always resolve C extensions. Add the module to generated-members in .pylintrc, or use # pylint: disable=no-member on the specific line.' },
            { title: 'ImportError during analysis', solution: 'Pylint imports the modules it analyses. Install your project dependencies first: pip install -e . then run pylint.' },
        ],
    },

    {
        name: 'RuboCop',
        slug: 'rubocop',
        iconSlug: 'ruby',
        type: 'cli',
        language: 'Ruby',
        formats: ['JSON'],
        tagline: 'Ruby static analyzer and formatter with JSON output',
        description: 'Integrate RuboCop with Vulnesis. Lint Ruby code for style violations, security issues, and performance anti-patterns, then upload JSON results.',
        keywords: 'RuboCop, Ruby, linter, code quality, static analysis, JSON, Vulnesis',
        docsUrl: 'https://docs.rubocop.org/',
        repoUrl: 'https://github.com/rubocop/rubocop',
        installMethod: 'gem',
        installCommand: `gem install rubocop

# Or add to Gemfile
bundle add rubocop --dev`,
        installNotes: 'RuboCop is a Ruby gem. The standard install is <code>gem install rubocop</code> for system-wide use, or add it to your <code>Gemfile</code> under <code>group :development, :test</code>. For security-specific checks, also install <code>rubocop-rails</code> for Rails projects.',
        scanCommand: `rubocop --format json --out rubocop.json`,
        scanExplainer: '<code>--format json</code> selects the JSON formatter. <code>--out</code> writes the output to a file. RuboCop scans all <code>.rb</code> files from the current directory by default.',
        scanLanguage: 'bash',
        overview: 'RuboCop is the standard Ruby linter and formatter, maintained by the Ruby community. It enforces guidelines across five departments: Layout (formatting), Lint (logic errors), Metrics (complexity), Naming, and Style. Security-specific cops live in the <code>rubocop-rails</code> and <code>rubocop-ast</code> extensions.',
        whatItDoes: 'Each finding is called an offense. Offenses include the cop name (e.g., <code>Security/YAMLLoad</code>), severity (convention/warning/error/fatal), file path, line range, and the offending code snippet. The JSON output is stable and is what Vulnesis ingests for deduplication.',
        prerequisites: [
            'Ruby 2.7+ installed',
            '.rubocop.yml configuration file (optional)',
        ],
        sections: [
            {
                heading: 'Generating a todo file to adopt incrementally',
                body: 'On an existing codebase with many violations, run <code>--auto-gen-config</code> to generate a <code>.rubocop_todo.yml</code> that silences all current violations.',
                code: `rubocop --auto-gen-config
# Then fix cops one at a time by removing entries from .rubocop_todo.yml`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Run only security cops', code: `rubocop --only Security --format json --out rubocop-security.json` },
            { title: 'Auto-correct safe offenses', code: `rubocop --autocorrect --format json --out rubocop.json` },
        ],
        ciSnippet: `- name: Run RuboCop
  run: |
    gem install rubocop
    rubocop --format json --out rubocop.json

- name: Upload to Vulnesis
  run: vulnesis upload --file rubocop.json`,
        troubleshooting: [
            { title: 'Too many offenses on first run', solution: 'Run rubocop --auto-gen-config to generate a .rubocop_todo.yml that silences all current violations. Fix cops incrementally over time.' },
            { title: 'Exit code 1 blocking CI', solution: 'RuboCop exits 1 when offenses are found. Use --fail-level=E to exit 0 for convention/warning offenses and only fail on errors.' },
        ],
    },
    {
        name: 'Biome',
        slug: 'biome',
        iconSlug: 'biome',
        type: 'cli',
        formats: ['SARIF'],
        tagline: 'Fast JavaScript/TypeScript toolchain with native SARIF output',
        description: 'Integrate Biome with Vulnesis. Format, lint, and check JS/TS/JSX/TSX/CSS code with SARIF 2.1.0 output for security and quality findings.',
        keywords: 'Biome, JavaScript, TypeScript, CSS, SARIF, linter, formatter, Vulnesis',
        docsUrl: 'https://biomejs.dev/',
        repoUrl: 'https://github.com/biomejs/biome',
        installMethod: 'npx',
        installCommand: 'npx @biomejs/biome --version',
        scanCommand: 'npx @biomejs/biome lint --reporter=sarif --reporter-file=biome.sarif .',
        scanLanguage: 'bash',
        overview: 'Biome is an extremely fast JavaScript/TypeScript/CSS toolchain written in Rust. It combines a linter, formatter, and import sorter in a single binary. Biome supports SARIF output natively via <code>--reporter=sarif</code>.',
        whatItDoes: 'Biome analyses JavaScript, TypeScript, JSX, TSX, and CSS files. Its lint rules cover correctness, suspicious patterns, style, and accessibility. The <code>ci</code> subcommand runs all checks in a single pass with SARIF output.',
        advancedCommands: [
            { title: 'Full CI check (format + lint + imports)', code: 'npx @biomejs/biome ci --reporter=sarif --reporter-file=biome.sarif .' },
            { title: 'Check specific paths', code: 'npx @biomejs/biome lint --reporter=sarif --reporter-file=biome.sarif src/ lib/' },
        ],
        ciSnippet: `- name: Run Biome
  run: npx @biomejs/biome ci --reporter=sarif --reporter-file=biome.sarif .
- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: biome
    path: biome.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'SARIF reporter not found', solution: 'The --reporter=sarif flag requires Biome v2.4+. Update with npx @biomejs/biome@latest.' },
            { title: 'No biome.json config', solution: 'Run npx @biomejs/biome init to create a biome.json configuration file.' },
        ],
    },

    {
        name: 'Stylelint',
        slug: 'stylelint',
        iconSlug: 'stylelint',
        type: 'cli',
        language: 'CSS / SCSS / Less / PostCSS',
        formats: ['JSON', 'SARIF'],
        tagline: 'Mighty CSS linter with JSON and SARIF output',
        description: 'Integrate Stylelint with Vulnesis. Lint CSS, SCSS, and Less files for errors and security anti-patterns, then upload JSON or SARIF results.',
        keywords: 'Stylelint, CSS, SCSS, Less, linter, code quality, JSON, SARIF, Vulnesis',
        docsUrl: 'https://stylelint.io/',
        repoUrl: 'https://github.com/stylelint/stylelint',
        installMethod: 'npx',
        installCommand: `# Run without installing
npx stylelint --version

# Or install locally
npm install --save-dev stylelint stylelint-config-standard`,
        installNotes: 'Stylelint requires a configuration file (<code>.stylelintrc.json</code>) or the <code>--config</code> flag. For SARIF output, install <code>stylelint-sarif-formatter</code>.',
        scanCommand: `# JSON output (built-in)
npx stylelint "**/*.{css,scss}" --formatter json > stylelint.json

# SARIF output (requires stylelint-sarif-formatter)
npm install --save-dev stylelint-sarif-formatter
npx stylelint "**/*.{css,scss}" \
  --custom-formatter=node_modules/stylelint-sarif-formatter \
  -o stylelint.sarif`,
        scanExplainer: 'The glob pattern scans all CSS and SCSS files recursively. <code>--formatter json</code> selects the built-in JSON formatter. For SARIF, the <code>stylelint-sarif-formatter</code> package provides a custom formatter compatible with Vulnesis.',
        scanLanguage: 'bash',
        overview: 'Stylelint is the standard linter for CSS and CSS-like languages (SCSS, Less, PostCSS). It enforces consistent conventions, catches syntax errors, and flags potential bugs like duplicate properties, invalid units, and selector specificity issues. Used by Google, GitHub, and most major frontend toolchains.',
        whatItDoes: 'Stylelint analyses stylesheets against configurable rules and reports violations with file path, line/column, rule name, and severity (warning/error). The JSON formatter produces an array (one entry per file) each containing a warnings array with individual findings.',
        prerequisites: [
            'Node.js 18+',
            'A Stylelint config file (.stylelintrc.json)',
            'stylelint-sarif-formatter (for SARIF output)',
        ],
        advancedCommands: [
            { title: 'Fix auto-fixable issues', code: `npx stylelint "**/*.{css,scss}" --fix` },
        ],
        ciSnippet: `- name: Run Stylelint
  run: |
    npm install stylelint stylelint-config-standard stylelint-sarif-formatter
    npx stylelint "**/*.{css,scss}" \
      --custom-formatter=node_modules/stylelint-sarif-formatter \
      -o stylelint.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: stylelint
    path: stylelint.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'No configuration file found', solution: 'Create a .stylelintrc.json in your project root: {"extends": ["stylelint-config-standard"]}. Install the config: npm install --save-dev stylelint-config-standard.' },
            { title: 'Glob pattern matches no files', solution: 'Wrap the glob in quotes: npx stylelint "**/*.css". Unquoted globs are expanded by the shell before Stylelint receives them.' },
        ],
    },

    {
        name: 'SwiftLint',
        slug: 'swiftlint',
        iconSlug: 'swift',
        type: 'cli',
        language: 'Swift',
        formats: ['JSON'],
        tagline: 'Swift style and code quality enforcer with JSON output',
        description: 'Integrate SwiftLint with Vulnesis. Enforce Swift coding conventions and catch potential issues, then upload JSON results for centralised tracking.',
        keywords: 'SwiftLint, Swift, iOS, macOS, linter, code quality, JSON, Vulnesis',
        docsUrl: 'https://realm.github.io/SwiftLint/',
        repoUrl: 'https://github.com/realm/SwiftLint',
        installMethod: 'binary',
        installCommand: `# macOS via Homebrew (recommended)
brew install swiftlint

# Or download binary from GitHub Releases
# https://github.com/realm/SwiftLint/releases/latest`,
        installNotes: 'SwiftLint is typically installed via Homebrew on macOS. For Linux CI runners, download the binary directly from GitHub Releases or use the Docker image.',
        scanCommand: `swiftlint lint --reporter json > swiftlint.json`,
        scanExplainer: '<code>--reporter json</code> selects the JSON reporter. SwiftLint scans all <code>.swift</code> files from the current directory unless a path is specified. Redirect stdout to a file. SwiftLint reads configuration from <code>.swiftlint.yml</code> in the project root.',
        scanLanguage: 'bash',
        overview: 'SwiftLint is the standard code quality tool for Swift, maintained by Realm and widely adopted across iOS, macOS, watchOS, and tvOS projects. It enforces the Swift API Design Guidelines with 200+ rules. SwiftLint integrates into Xcode as a build phase script and runs standalone in CI pipelines.',
        whatItDoes: 'SwiftLint checks for naming conventions, code complexity, potential bugs (force_cast, force_try, implicitly_unwrapped_optional), and security-relevant patterns. Rules are categorised as opt-in (disabled by default) or default (enabled). The JSON reporter produces an array of violations with file path, line, severity, reason, and rule ID.',
        prerequisites: [
            'macOS with Xcode Command Line Tools, or Linux',
            '.swiftlint.yml in the project root (optional but recommended)',
        ],
        advancedCommands: [
            { title: 'Autocorrect safe violations', code: `swiftlint --fix && swiftlint lint --reporter json > swiftlint.json` },
            { title: 'Run in Docker (Linux)', code: `docker run --rm -v $(pwd):/work -w /work ghcr.io/realm/swiftlint:latest lint --reporter json > swiftlint.json` },
        ],
        ciSnippet: `- name: Run SwiftLint
  runs-on: macos-latest
  run: |
    brew install swiftlint
    swiftlint lint --reporter json > swiftlint.json

- name: Upload to Vulnesis
  run: vulnesis upload --file swiftlint.json`,
        troubleshooting: [
            { title: 'swiftlint: command not found', solution: 'Install via Homebrew: brew install swiftlint. On CI, add brew install swiftlint before the lint step.' },
            { title: 'Warnings from generated code or Pods', solution: 'Add excluded: [Pods, .build, DerivedData] to .swiftlint.yml to skip generated and vendored files.' },
        ],
    },

    {
        name: 'ktlint',
        slug: 'ktlint',
        iconSlug: 'kotlin',
        type: 'cli',
        language: 'Kotlin',
        formats: ['SARIF'],
        tagline: 'Anti-bikeshedding Kotlin linter with native SARIF output',
        description: 'Integrate ktlint with Vulnesis. Lint Kotlin code for style violations and formatting issues, then upload SARIF results for centralised tracking.',
        keywords: 'ktlint, Kotlin, Android, linter, code quality, SARIF, Vulnesis',
        docsUrl: 'https://pinterest.github.io/ktlint/',
        repoUrl: 'https://github.com/pinterest/ktlint',
        installMethod: 'binary',
        installCommand: `# Download the latest standalone binary
curl -sSLO https://github.com/pinterest/ktlint/releases/latest/download/ktlint
chmod +x ktlint && sudo mv ktlint /usr/local/bin/

# Or via Homebrew on macOS
brew install ktlint`,
        installNotes: 'ktlint ships as a standalone executable JAR. The GitHub Releases page always has the latest binary. Requires Java 11+.',
        scanCommand: `ktlint --reporter=sarif,output=ktlint.sarif "src/**/*.kt" "**/*.kts"`,
        scanExplainer: 'The <code>--reporter=sarif,output=ktlint.sarif</code> syntax selects the SARIF reporter and writes to a file. You can specify file patterns as positional arguments.',
        scanLanguage: 'bash',
        overview: 'ktlint is the official Pinterest-maintained Kotlin linter implementing the Kotlin Coding Conventions and the Android Kotlin Style Guide. It is opinionated by design, and "anti-bikeshedding" means no configuration debate. ktlint covers formatting and potential bugs (wildcard imports, unused imports). Since ktlint 0.49+, native SARIF output is supported.',
        whatItDoes: 'ktlint parses Kotlin source files and checks them against built-in rules. The <code>--reporter=sarif</code> flag produces SARIF v2.1.0 output, which Vulnesis accepts natively. ktlint can also auto-format code with <code>--format</code>.',
        prerequisites: [
            'Java 11+',
            'The ktlint binary on your PATH',
        ],
        advancedCommands: [
            { title: 'Multiple reporters simultaneously', code: `ktlint --reporter=plain --reporter=sarif,output=ktlint.sarif` },
            { title: 'Auto-format and then lint', code: `ktlint --format && ktlint --reporter=sarif,output=ktlint.sarif` },
            { title: 'Via Gradle', code: `# build.gradle.kts:
plugins { id("org.jlleitschuh.gradle.ktlint") version "12.1.0" }
# Run with:
./gradlew ktlintCheck` },
        ],
        ciSnippet: `- name: Download ktlint
  run: |
    curl -sSLO https://github.com/pinterest/ktlint/releases/latest/download/ktlint
    chmod +x ktlint && sudo mv ktlint /usr/local/bin/

- name: Run ktlint
  run: ktlint --reporter=sarif,output=ktlint.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: ktlint
    path: ktlint.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'ktlint: Permission denied', solution: 'Make the binary executable: chmod +x ktlint. Then move to PATH: sudo mv ktlint /usr/local/bin/.' },
            { title: 'SARIF file is empty or missing', solution: 'Verify reporter syntax: --reporter=sarif,output=ktlint.sarif (comma between reporter and output, no spaces).' },
        ],
    },

    {
        name: 'Android Lint',
        slug: 'android-lint',
        iconSlug: 'android',
        type: 'cli',
        language: 'Java / Kotlin (Android)',
        formats: ['SARIF'],
        tagline: 'Google\'s built-in Android project analyzer with SARIF output',
        description: 'Integrate Android Lint with Vulnesis. Run Gradle lint checks on Android projects and upload the SARIF report for centralised vulnerability management.',
        keywords: 'Android Lint, Android, Kotlin, Java, Gradle, SARIF, static analysis, Vulnesis',
        docsUrl: 'https://developer.android.com/studio/write/lint',
        installMethod: 'binary',
        installCommand: `# Android Lint is included in the Android Gradle Plugin, no separate install needed.
# Verify your Android project has AGP 4.2+ in build.gradle

# Run lint (from project root)
./gradlew lint`,
        installNotes: 'Android Lint is bundled with the Android Gradle Plugin (AGP) and does not require a separate installation. SARIF output was added in AGP 4.2.0. The SARIF file is written to <code>app/build/reports/lint-results-debug.sarif</code>.',
        scanCommand: `# Configure SARIF output in build.gradle:
# android { lint { sarifReport = true } }

# Then run:
./gradlew lint

# SARIF output: app/build/reports/lint-results-debug.sarif`,
        scanExplainer: 'Set <code>sarifReport = true</code> in the <code>lint { }</code> block of your app module\'s <code>build.gradle</code>. The <code>./gradlew lint</code> task runs lint against all variants; use <code>./gradlew lintDebug</code> for just the debug variant.',
        scanLanguage: 'bash',
        overview: 'Android Lint is Google\'s static analysis tool built into the Android Gradle Plugin. It checks Android projects for correctness, security, performance, usability, accessibility, and internationalization issues across Java, Kotlin, XML layout files, Gradle scripts, and resource files. Android Lint ships with 350+ built-in checks.',
        whatItDoes: 'Android Lint identifies real-world Android bugs: insecure WebView configurations (<code>SetJavaScriptEnabled</code>), exported Activities without permissions, hardcoded strings, missing ProGuard rules, deprecated API usage, and potential crashes. SARIF output is available via the Gradle DSL (<code>sarifReport = true</code>) since AGP 4.2.',
        prerequisites: [
            'Android Gradle Plugin 4.2+',
            'Java 11+ (for running Gradle)',
            'A valid Android project with build.gradle',
        ],
        sections: [
            {
                heading: 'Configuring SARIF output in build.gradle',
                body: 'Add the <code>lint { }</code> block to your app module\'s <code>build.gradle</code>.',
                code: `// Groovy DSL (build.gradle)
android {
    lint {
        sarifReport = true
        sarifOutput = file("\${project.buildDir}/reports/lint-results.sarif")
        abortOnError = false
    }
}`,
                codeLanguage: 'groovy',
                codeFilename: 'app/build.gradle',
            },
        ],
        advancedCommands: [
            { title: 'Kotlin DSL', code: `android { lint { sarifReport = true; abortOnError = false } }` },
            { title: 'Run lint for release variant', code: `./gradlew lintRelease` },
        ],
        ciSnippet: `- name: Set up JDK
  uses: actions/setup-java@v4
  with:
    java-version: '17'
    distribution: 'temurin'

- name: Run Android Lint
  run: ./gradlew lint

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: android-lint
    path: app/build/reports/lint-results-debug.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'SARIF file not generated', solution: 'Ensure sarifReport = true is set in the lint { } block of your app module\'s build.gradle (not the root). Run ./gradlew lint (not assemble) to trigger lint.' },
            { title: 'AGP version too old for SARIF', solution: 'SARIF support requires AGP 4.2+. Update your classpath: classpath \'com.android.tools.build:gradle:8.0.0\'.' },
        ],
    },

    {
        name: 'Code Climate',
        slug: 'code-climate',
        iconSlug: 'codeclimate',
        type: 'saas',
        language: 'Ruby, JavaScript, Python, PHP, Go, and more',
        formats: ['JSON'],
        tagline: 'Automated code review platform with maintainability and security analysis',
        description: 'Integrate Code Climate with Vulnesis. Export analysis results as JSON using the Code Climate CLI or platform API.',
        keywords: 'Code Climate, code quality, maintainability, security, JSON, Vulnesis',
        docsUrl: 'https://docs.codeclimate.com/',
        overview: 'Code Climate is an automated code review platform that analyses code quality and maintainability. It runs analysis engines (ESLint, RuboCop, Brakeman, SonarPython) as Docker containers and aggregates findings into a unified JSON format. The CLI runs locally or in CI.',
        whatItDoes: 'Code Climate runs multiple analysis engines against your codebase and produces a Code Climate JSON array, a newline-delimited stream of issue objects. Each issue includes category (Bug Risk, Security, Style), description, severity, location, and the engine that produced it.',
        prerequisites: [
            'Docker (the CLI runs engines as containers)',
            'code-climate CLI binary',
            '.codeclimate.yml configuration file',
        ],
        saasExportSteps: [
            'Install the Code Climate CLI: curl -L https://github.com/codeclimate/codeclimate/releases/latest/download/codeclimate-linux-amd64 -o codeclimate && chmod +x codeclimate && sudo mv codeclimate /usr/local/bin/',
            'Create .codeclimate.yml to configure engines.',
            'Run: codeclimate analyze -f json > codeclimate.json',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Install Code Climate CLI
curl -L https://github.com/codeclimate/codeclimate/releases/latest/download/codeclimate-linux-amd64 \
  -o codeclimate && chmod +x codeclimate && sudo mv codeclimate /usr/local/bin/

# Run analysis
codeclimate analyze -f json > codeclimate.json

# Upload to Vulnesis
vulnesis upload --file codeclimate.json`,
        troubleshooting: [
            { title: 'Docker not running', solution: 'Code Climate CLI requires Docker. Start Docker Desktop or the Docker daemon before running codeclimate analyze.' },
            { title: 'Analysis very slow on first run', solution: 'Code Climate pulls Docker images for each engine on first run. Run codeclimate engines:install to pre-pull images.' },
        ],
    },

    {
        name: 'lintr',
        slug: 'lintr',
        iconSlug: 'lintr',
        type: 'cli',
        language: 'R',
        formats: ['SARIF'],
        tagline: 'Static code analysis for R with SARIF output',
        description: 'Integrate lintr with Vulnesis. Lint R source files for style, syntax, and potential bugs, then upload the SARIF report for tracking.',
        keywords: 'lintr, R, linter, static analysis, SARIF, Vulnesis, data science',
        docsUrl: 'https://lintr.r-lib.org/',
        repoUrl: 'https://github.com/r-lib/lintr',
        installMethod: 'binary',
        installCommand: `# Install from CRAN inside R
install.packages("lintr")`,
        installNotes: 'lintr is an R package installed via CRAN. It requires the <code>jsonlite</code> package for SARIF output, installed automatically as a dependency. Run lint workflow as an R script invoked from the shell with <code>Rscript</code>.',
        scanCommand: `Rscript -e "
library(lintr)
lints <- lint_dir('.')
sarif_output(lints, filename = 'lintr.sarif')
"`,
        scanExplainer: '<code>lint_dir(\'.\')</code> recursively lints all <code>.R</code> files. The result is passed to <code>sarif_output()</code> which writes SARIF v2.1.0. The <code>sarif_output()</code> function requires <code>jsonlite</code>.',
        scanLanguage: 'bash',
        overview: 'lintr is the standard static analysis tool for R, maintained by the r-lib team (part of Posit/RStudio). It checks R source code for syntax errors, style violations following the tidyverse style guide, and potential bugs. Used in R packages submitted to CRAN and in data science CI pipelines.',
        whatItDoes: 'lintr applies linters (individual checks) to each R file. Key linters include <code>object_usage_linter</code> (unused variables), <code>absolute_path_linter</code> (hardcoded paths), and <code>cyclocomp_linter</code> (excessive complexity). The <code>sarif_output()</code> function converts lint results to SARIF v2.1.0.',
        prerequisites: [
            'R 4.0+',
            'lintr and jsonlite packages installed from CRAN',
        ],
        sections: [
            {
                heading: 'Configuring linters with .lintr',
                body: 'lintr reads a <code>.lintr</code> file from the project root to configure which linters to enable.',
                code: `linters: linters_with_defaults(
  line_length_linter(120),
  object_usage_linter = NULL
)
exclusions: list("tests", "R/zzz.R")`,
                codeLanguage: 'r',
                codeFilename: '.lintr',
            },
        ],
        ciSnippet: `- name: Set up R
  uses: r-lib/actions/setup-r@v2

- name: Install lintr
  run: Rscript -e "install.packages('lintr')"

- name: Run lintr
  run: |
    Rscript -e "
    library(lintr)
    lints <- lint_dir('.')
    sarif_output(lints, 'lintr.sarif')
    "

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: lintr
    path: lintr.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'sarif_output not found', solution: 'Update lintr to version 3.1.0 or later: install.packages("lintr"). Also ensure jsonlite is installed.' },
            { title: 'No R files found by lint_dir', solution: 'Pass the explicit directory: lint_dir("R/") or lint_dir("src/"). Check that R files have the .R extension (case-sensitive on Linux).' },
        ],
    },

    // ── SBOM Generation ────────────────────────────────────────────────


    {
        name: 'Microsoft SBOM Tool',
        slug: 'ms-sbom-tool',
        iconSlug: 'microsoft',
        type: 'cli',
        language: '.NET, Node.js, Python, Go, Java, Ruby, Rust, and more',
        formats: ['SPDX'],
        tagline: 'Microsoft\'s open-source SPDX SBOM generator, multi-ecosystem with automatic component detection',
        description: 'Integrate the Microsoft SBOM Tool with Vulnesis. Generate SPDX 2.2 or 3.0 SBOMs for any project by detecting components across 10+ package ecosystems. Upload the SPDX JSON to Vulnesis.',
        keywords: 'Microsoft SBOM Tool, SPDX, SBOM, supply chain, Vulnesis',
        docsUrl: 'https://github.com/microsoft/sbom-tool',
        repoUrl: 'https://github.com/microsoft/sbom-tool',
        installMethod: 'binary',
        installCommand: `# Linux/macOS binary
curl -Lo sbom-tool https://github.com/microsoft/sbom-tool/releases/latest/download/sbom-tool-linux-x64
chmod +x sbom-tool && sudo mv sbom-tool /usr/local/bin/

# macOS Homebrew
brew install sbom-tool

# .NET Global Tool
dotnet tool install --global Microsoft.Sbom.DotNetTool`,
        installNotes: 'The binary download is the simplest installation method. The tool uses the <a href="https://github.com/microsoft/component-detection" target="_blank">Component Detection</a> library to find dependencies across 10+ ecosystems without executing build commands.',
        scanCommand: `sbom-tool generate \
  -b . \
  -bc . \
  -pn my-project \
  -pv 1.0.0 \
  -ps my-organisation \
  -nsb https://my-organisation.com/sbom`,
        scanExplainer: 'The <code>generate</code> subcommand requires five flags: <code>-b</code> (build drop path), <code>-bc</code> (build components path, source root), <code>-pn</code> (package name), <code>-pv</code> (version), <code>-ps</code> (package supplier), and <code>-nsb</code> (namespace base URI). The SBOM is written to <code>{-b}/_manifest/spdx_2.2/manifest.spdx.json</code>.',
        scanLanguage: 'bash',
        overview: 'The Microsoft SBOM Tool is an open-source SPDX SBOM generator supporting .NET/NuGet, Node.js/npm/Yarn, Python/pip, Go modules, Java/Maven/Gradle, Ruby/Gems, and Rust/Cargo. It uses static analysis to detect components from lock files and manifest files without running builds, making it safe for CI pipelines.',
        whatItDoes: 'The tool scans the build components path for package manifests and lock files, extracts component names, versions, and licences using the Component Detection library, queries the ClearlyDefined API for enriched licence data, and produces an SPDX 2.2 or 3.0 JSON SBOM with accurate purls, hashes, and licence expressions.',
        prerequisites: [
            'No build tools required: components are detected statically from manifest files',
            'For .NET tool: .NET 6+ SDK',
        ],
        outputExplainer: 'The SBOM is written to <code>{-b path}/_manifest/spdx_2.2/manifest.spdx.json</code>. It is a valid SPDX 2.2 JSON document with a packages array containing each detected component with SPDXID, version, downloadLocation, licenseConcluded, and checksums. Upload this SPDX JSON to Vulnesis.',
        advancedCommands: [
            { title: 'Generate SPDX 3.0 SBOM', code: `sbom-tool generate -b . -bc . -pn my-project -pv 1.0.0 -ps my-org -nsb https://my-org.com/sbom -mi SPDX:3.0` },
            { title: 'Custom output directory', code: `sbom-tool generate -b . -bc . -pn my-project -pv 1.0.0 -ps my-org -nsb https://my-org.com/sbom -m ./sbom-output/` },
        ],
        ciSnippet: `- name: Generate SPDX SBOM
  run: |
    curl -Lo sbom-tool https://github.com/microsoft/sbom-tool/releases/latest/download/sbom-tool-linux-x64
    chmod +x sbom-tool
    ./sbom-tool generate \
      -b . -bc . \
      -pn \${{ github.repository }} \
      -pv \${{ github.sha }} \
      -ps my-org \
      -nsb https://my-org.com/sbom

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: ms-sbom-tool
    path: _manifest/spdx_2.2/manifest.spdx.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Empty packages array in SBOM', solution: 'Ensure the source code directory contains recognisable manifest files (package.json, requirements.txt, go.mod, pom.xml, etc.). The tool does not execute build commands, lock files provide more accurate dependency data.' },
            { title: 'Namespace base URI is required', solution: 'The -nsb flag is mandatory and should be a URI unique to your organisation (e.g., https://mycompany.com/sbom). It does not need to be a real accessible URL.' },
        ],
    },

    {
        name: 'SPDX SBOM Generator',
        slug: 'spdx-sbom-generator',
        iconSlug: 'spdx',
        type: 'cli',
        language: 'Go, Node.js, Python, Java, Rust, PHP, Ruby, Swift, .NET',
        formats: ['SPDX'],
        tagline: 'Archived multi-ecosystem SPDX SBOM generator: use Trivy or Syft for new projects',
        description: 'Generate SPDX SBOMs from GoMod, npm, PyPI, Maven, Cargo, and more. Note: this project was archived January 2025; Trivy or Syft are recommended for new projects.',
        keywords: 'SPDX, SBOM, supply chain, Vulnesis',
        docsUrl: 'https://github.com/opensbom-generator/spdx-sbom-generator',
        repoUrl: 'https://github.com/opensbom-generator/spdx-sbom-generator',
        installMethod: 'binary',
        installCommand: `# Binary download (macOS/Linux/Windows): last release v0.0.15
# https://github.com/opensbom-generator/spdx-sbom-generator/releases

# macOS Homebrew
brew install spdx-sbom-generator`,
        installNotes: '⚠️ The SPDX SBOM Generator was <strong>archived on January 13, 2025</strong> and is no longer maintained. The last release is v0.0.15. The SPDX community recommends <strong>Trivy</strong> (<code>trivy fs . --format spdx-json</code>) or <strong>Syft</strong> for new projects.',
        scanCommand: `# Generate SPDX SBOM for the current project
spdx-sbom-generator -p . -o ./sbom/

# JSON format and SPDX 2.3
spdx-sbom-generator -p . -o ./sbom/ -f json -s 2.3`,
        scanExplainer: '<code>-p</code> specifies the project directory. The tool auto-detects the package manager from the manifest file. <code>-o</code> sets the output directory. <code>-f json</code> controls the serialisation format.',
        scanLanguage: 'bash',
        overview: 'SPDX SBOM Generator was a community tool for generating SPDX-compliant SBOMs from 11 package ecosystems. It was archived after losing active maintainers, with the SPDX community recommending migration to Trivy or Syft.',
        whatItDoes: 'The tool detects the package ecosystem from manifest files and extracts component information (name, version, licence, download URL) to produce SPDX 2.2 documents. Each detected package is listed as an SPDX Package element with relationships mapping the dependency graph.',
        prerequisites: [
            'spdx-sbom-generator binary (last release v0.0.15)',
            'Note: archived January 2025: consider Trivy or Syft for new projects',
        ],
        sections: [
            {
                heading: 'Recommended alternatives',
                body: 'Since this project is archived, use these actively maintained tools:',
                code: `# Trivy (Aqua Security): SPDX JSON
trivy fs . --format spdx-json --output sbom.spdx.json

# Syft (Anchore): SPDX JSON
syft . -o spdx-json=sbom.spdx.json

# Microsoft SBOM Tool: SPDX 2.2/3.0
sbom-tool generate -b . -bc . -pn myproject -pv 1.0 -ps myorg -nsb https://myorg.com`,
                codeLanguage: 'bash',
            },
        ],
        ciSnippet: `# Note: using Trivy as the recommended modern alternative
- name: Generate SPDX SBOM
  run: trivy fs . --format spdx-json --output sbom.spdx.json

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: spdx-sbom-generator
    path: sbom.spdx.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Project is archived: should I use it?', solution: 'For new projects, migrate to Trivy (trivy fs . --format spdx-json) or Syft (syft . -o spdx-json), which are actively maintained and support more ecosystems.' },
        ],
    },

    {
        name: 'DISTRO2SBOM',
        slug: 'distro2sbom',
        iconSlug: 'spdx',
        type: 'cli',
        language: 'Linux distributions (RPM, DEB), Windows, FreeBSD',
        formats: ['CycloneDX', 'SPDX'],
        tagline: 'Generate SBOMs from installed OS packages: Linux, Windows, and FreeBSD system inventory',
        description: 'Integrate DISTRO2SBOM with Vulnesis. Generate SPDX or CycloneDX SBOMs from the installed packages on Linux (RPM/DEB), Windows, or FreeBSD systems. Ideal for OS-level supply chain visibility.',
        keywords: 'DISTRO2SBOM, SBOM, Linux, RPM, DEB, SPDX, CycloneDX, Vulnesis',
        docsUrl: 'https://github.com/anthonyharrison/distro2sbom',
        repoUrl: 'https://github.com/anthonyharrison/distro2sbom',
        installMethod: 'uv',
        installCommand: `# Recommended - run without global install
uv run --with distro2sbom distro2sbom --version

# Install globally with pip
pip install distro2sbom`,
        installNotes: 'DISTRO2SBOM is a Python tool that queries the OS package manager directly. It must be run on the system you want to inventory. On Debian/Ubuntu it queries <code>dpkg</code>, on RHEL/CentOS it queries <code>rpm</code>. Auto-detection with <code>--distro auto</code> works on most Linux distributions.',
        scanCommand: `# Auto-detect distribution and generate CycloneDX SBOM
uv run --with distro2sbom distro2sbom \
  --distro auto \
  --system \
  --sbom cyclonedx \
  --format json \
  -o distro-sbom.cdx.json

# Generate SPDX SBOM
uv run --with distro2sbom distro2sbom \
  --distro auto \
  --system \
  --sbom spdx \
  --format json \
  -o distro-sbom.spdx.json`,
        scanExplainer: '<code>--distro auto</code> auto-detects the Linux distribution type (rpm/deb). <code>--system</code> generates an SBOM for all installed system packages. <code>--sbom cyclonedx</code> or <code>--sbom spdx</code> selects the output standard. <code>--format json</code> selects JSON serialisation.',
        scanLanguage: 'bash',
        overview: 'DISTRO2SBOM generates Software Bills of Materials from the package inventory of operating systems. It queries native package managers (dpkg, rpm, Windows registry, FreeBSD pkg) to enumerate all installed software components with their versions and extracts licence information where available. This provides OS-level supply chain analysis of deployed servers, containers, and appliances.',
        whatItDoes: 'DISTRO2SBOM enumerates all packages installed on the current system or from a package list file. For each package, it extracts name, version, maintainer, and description. In CycloneDX output, packages appear as <code>component</code> elements with type <code>library</code>. In SPDX output, they are <code>package</code> elements.',
        prerequisites: [
            'Python 3.9+',
            'Linux system with dpkg (Debian/Ubuntu), rpm (RHEL/CentOS/Fedora), or pkg (FreeBSD)',
            'Run on the target system, the tool queries the live package database',
        ],
        advancedCommands: [
            { title: 'Scan a specific package and its dependencies', code: `uv run --with distro2sbom distro2sbom --distro auto --package nginx --sbom cyclonedx --format json -o nginx-sbom.cdx.json` },
            { title: 'Scan from a package list file', code: `dpkg --list > dpkg-packages.txt
uv run --with distro2sbom distro2sbom --distro deb --input-file dpkg-packages.txt --sbom cyclonedx --format json -o distro-sbom.cdx.json` },
        ],
        ciSnippet: `- name: Generate OS package SBOM
  run: |
    pip install distro2sbom
    distro2sbom --distro auto --system --sbom cyclonedx --format json -o distro-sbom.cdx.json

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: distro2sbom
    path: distro-sbom.cdx.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'distro2sbom --distro auto fails', solution: 'Auto-detection reads /etc/os-release to determine the distribution type. On minimal containers, specify explicitly: --distro deb (Debian/Ubuntu/Mint) or --distro rpm (RHEL/CentOS/Fedora).' },
            { title: 'Empty components in output', solution: 'Ensure the tool has read access to the package database (/var/lib/dpkg/info/ on Debian, /var/lib/rpm/ on RPM). The tool does not require root access for read operations.' },
        ],
    },

    {
        name: 'Cosign',
        slug: 'cosign',
        iconSlug: 'sigstore',
        type: 'cli',
        language: 'Container images and artifacts',
        formats: ['CycloneDX', 'SPDX'],
        tagline: 'Sigstore container signing and SBOM attestation: cryptographically bind SBOMs to container images',
        description: 'Integrate Cosign with Vulnesis. Sign container images and attach SBOM attestations using Sigstore\'s keyless signing infrastructure. Extract the SBOM from attestations for Vulnesis upload.',
        keywords: 'Cosign, Sigstore, container signing, SBOM, attestation, CycloneDX, SPDX, Vulnesis',
        docsUrl: 'https://docs.sigstore.dev/cosign/',
        repoUrl: 'https://github.com/sigstore/cosign',
        installMethod: 'go',
        installCommand: `# Go install (Go 1.20+)
go install github.com/sigstore/cosign/v3/cmd/cosign@latest

# Homebrew (macOS/Linux)
brew install cosign

# Binary download
curl -O -L https://github.com/sigstore/cosign/releases/latest/download/cosign-linux-amd64
sudo mv cosign-linux-amd64 /usr/local/bin/cosign && sudo chmod +x /usr/local/bin/cosign

# GitHub Actions
- uses: sigstore/cosign-installer@v3.10.0`,
        installNotes: 'Cosign is part of the Sigstore project for software signing. The recommended approach is <strong>keyless signing</strong> using OIDC identity tokens (works automatically in GitHub Actions). For environments without OIDC, use <code>cosign generate-key-pair</code> to create a traditional key pair.',
        scanCommand: `# Attach an SBOM to a container image (keyless, in CI)
cosign attest \
  --type spdx \
  --predicate sbom.spdx.json \
  my-registry/my-image:latest

# Attach a CycloneDX SBOM
cosign attest \
  --type cyclonedx \
  --predicate sbom.cdx.json \
  my-registry/my-image:latest`,
        scanExplainer: '<code>cosign attest</code> attaches a signed attestation (SBOM) to a container image in the OCI registry. <code>--type spdx</code> or <code>--type cyclonedx</code> specifies the predicate type. In GitHub Actions, keyless signing uses the workflow\'s OIDC token automatically, no key management needed.',
        scanLanguage: 'bash',
        overview: 'Cosign is the container signing component of the Sigstore project. Its primary use case is cryptographically signing container images and attaching verifiable attestations (SBOMs, vulnerability reports, build provenance) to them. Cosign supports keyless signing using OIDC identity tokens and traditional key-based signing.',
        whatItDoes: 'Cosign signs container images, attaches attestations (SBOMs, SLSA provenance, custom predicates), and verifies signatures at deploy time. For SBOMs: generate with Syft/Trivy → attach with <code>cosign attest</code> → verify at deploy time with <code>cosign verify-attestation</code>. This creates a cryptographic chain of custody from source to production.',
        prerequisites: [
            'Container registry access (Docker Hub, GHCR, ECR, GCR)',
            'OIDC token available in CI for keyless signing',
            'SBOM file to attach (generate with Syft, Trivy, etc.)',
        ],
        sections: [
            {
                heading: 'Full signing workflow with Syft SBOM',
                body: 'Generate an SBOM with Syft, sign the container image, and attach the SBOM as an attestation.',
                code: `# 1. Build and push the container image
docker build -t my-registry/my-image:latest .
docker push my-registry/my-image:latest

# 2. Generate SBOM with Syft
syft my-registry/my-image:latest -o spdx-json=sbom.spdx.json

# 3. Sign the image (keyless in GitHub Actions)
cosign sign my-registry/my-image:latest

# 4. Attach SBOM attestation
cosign attest --type spdx --predicate sbom.spdx.json my-registry/my-image:latest`,
                codeLanguage: 'bash',
            },
            {
                heading: 'Extracting SBOM from attestation for Vulnesis',
                body: 'After an SBOM is attached as an attestation, extract it for Vulnesis upload.',
                code: `cosign verify-attestation \
  --type spdx \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  --certificate-identity-regexp "https://github.com/YOUR-ORG/.*" \
  my-registry/my-image:latest | jq -r '.[0].payload' | base64 -d | jq '.predicate' > sbom.spdx.json

vulnesis upload --file sbom.spdx.json`,
                codeLanguage: 'bash',
            },
        ],
        ciSnippet: `# The job these steps belong to needs:
#   permissions:
#     id-token: write
#     packages: write

- name: Install Cosign and Syft
  uses: sigstore/cosign-installer@v3.10.0

- name: Generate SBOM
  run: syft \$IMAGE_URI -o spdx-json=sbom.spdx.json

- name: Sign image and attach SBOM
  run: |
    cosign sign \$IMAGE_URI
    cosign attest --type spdx --predicate sbom.spdx.json \$IMAGE_URI

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: cosign
    path: sbom.spdx.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Error: no token found: OIDC token not available', solution: 'Add permissions: id-token: write to your GitHub Actions workflow job. This grants the workflow permission to request an OIDC token.' },
            { title: 'cosign: access denied pushing signature', solution: 'Cosign stores signatures as OCI artifacts. The pushing identity needs write access to the registry. For GHCR: add packages: write to workflow permissions.' },
        ],
    },

    {
        name: 'CycloneDX CLI',
        slug: 'cyclonedx-cli',
        iconSlug: 'cyclonedx',
        type: 'cli',
        language: 'CycloneDX / SPDX (format conversion)',
        formats: ['CycloneDX', 'SPDX'],
        tagline: 'Official CycloneDX CLI: merge, validate, convert, and sign SBOMs between formats and spec versions',
        description: 'Integrate CycloneDX CLI with Vulnesis. Validate CycloneDX SBOMs for spec compliance, merge multiple SBOMs into one, convert between CycloneDX XML/JSON and SPDX formats.',
        keywords: 'CycloneDX, CLI, SBOM, validation, merge, convert, SPDX, Vulnesis',
        docsUrl: 'https://github.com/CycloneDX/cyclonedx-cli',
        repoUrl: 'https://github.com/CycloneDX/cyclonedx-cli',
        installMethod: 'binary',
        installCommand: `# Homebrew (macOS/Linux)
brew install cyclonedx/cyclonedx/cyclonedx-cli

# Binary download (Linux x64)
curl -L https://github.com/CycloneDX/cyclonedx-cli/releases/latest/download/cyclonedx-linux-x64 \
  -o cyclonedx-cli && chmod +x cyclonedx-cli && sudo mv cyclonedx-cli /usr/local/bin/`,
        installNotes: 'CycloneDX CLI is a .NET application distributed as self-contained binaries for Windows x64, Linux x64, and macOS x64. It is not a scanner: it is an SBOM manipulation tool for validation, conversion, and merging.',
        scanCommand: `# Validate a CycloneDX SBOM
cyclonedx-cli validate \
  --input-file bom.json \
  --input-version v1_6

# Convert CycloneDX JSON to XML
cyclonedx-cli convert \
  --input-file bom.json \
  --output-file bom.xml \
  --output-format xml

# Convert to SPDX JSON
cyclonedx-cli convert \
  --input-file bom.cdx.json \
  --output-file bom.spdx.json \
  --output-format spdxjson`,
        scanExplainer: 'CycloneDX CLI is not a scanner: it is an SBOM manipulation tool. <code>validate</code> checks a BOM against the CycloneDX schema. <code>convert</code> transforms between formats (json, xml, protobuf, csv, spdxjson) and spec versions (v1_0 through v1_7). <code>merge</code> combines multiple SBOMs into a single document.',
        scanLanguage: 'bash',
        overview: 'CycloneDX CLI is the official command-line tool from the CycloneDX project for working with BOM documents. It handles three primary tasks: <strong>validation</strong> (checking BOMs against the spec schema), <strong>conversion</strong> (transforming between CycloneDX XML/JSON/protobuf and SPDX JSON, including spec version upgrades), and <strong>merging</strong> (combining multiple component SBOMs into a comprehensive application BOM).',
        whatItDoes: 'CycloneDX CLI validates SBOMs to ensure they conform to the CycloneDX specification, converts between serialisation formats and spec versions, and merges multiple component-level SBOMs into a hierarchical application SBOM. The sign/verify commands use RSA key pairs for BOM integrity verification.',
        prerequisites: [
            'CycloneDX or SPDX BOM files to process',
            'On Linux: libc6, libgcc1, libssl (usually pre-installed)',
        ],
        sections: [
            {
                heading: 'Merging multiple SBOMs',
                body: 'In a microservices architecture, each service generates its own SBOM. The merge command combines them into a single application-level SBOM.',
                code: `# Flat merge (all components in one list)
cyclonedx-cli merge \
  --input-files service-a-bom.json service-b-bom.json service-c-bom.json \
  --output-file app-bom.json

# Hierarchical merge (services as sub-components)
cyclonedx-cli merge \
  --input-files service-a-bom.json service-b-bom.json \
  --output-file app-bom.json \
  --hierarchical --name "my-application" --version "2.0.0"`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Upgrade CycloneDX spec version', code: `cyclonedx-cli convert --input-file old-bom.json --output-file new-bom.json --output-version v1_6` },
            { title: 'CSV export for spreadsheet analysis', code: `cyclonedx-cli convert --input-file bom.json --output-file bom.csv --output-format csv` },
        ],
        ciSnippet: `- name: Install CycloneDX CLI
  run: |
    curl -L https://github.com/CycloneDX/cyclonedx-cli/releases/latest/download/cyclonedx-linux-x64 \
      -o cyclonedx-cli && chmod +x cyclonedx-cli && sudo mv cyclonedx-cli /usr/local/bin/

- name: Validate and convert SBOM
  run: |
    cyclonedx-cli validate --input-file bom.json --fail-on-errors
    cyclonedx-cli convert --input-file bom.json --output-file bom-v16.json --output-version v1_6

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: cyclonedx-cli
    path: bom-v16.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Validation fails on valid SBOM', solution: 'Specify --input-version matching the actual spec version in the BOM. If the BOM has specVersion: 1.4, use --input-version v1_4. Mismatched versions cause schema validation failures.' },
            { title: 'Missing shared libraries on Linux', solution: 'Install libssl and libicu: sudo apt-get install -y libc6 libgcc1 libssl-dev libicu-dev.' },
        ],
    },

    {
        name: 'CycloneDX Maven Plugin',
        slug: 'cyclonedx-maven',
        iconSlug: 'maven',
        type: 'cli',
        formats: ['CycloneDX'],
        tagline: 'Official CycloneDX Maven plugin for generating SBOM JSON/XML from Maven projects',
        description: 'Integrate the CycloneDX Maven Plugin with Vulnesis. Generate a CycloneDX SBOM from your Maven project including all dependencies, then upload to Vulnesis.',
        keywords: 'CycloneDX, Maven, SBOM, BOM, Java, dependency scanning, Vulnesis',
        docsUrl: 'https://cyclonedx.github.io/cyclonedx-maven-plugin/',
        repoUrl: 'https://github.com/CycloneDX/cyclonedx-maven-plugin',
        installMethod: 'binary',
        installCommand: `# No separate install required: invoke directly via Maven
# Or add to pom.xml for persistent configuration:
# <plugin>
#   <groupId>org.cyclonedx</groupId>
#   <artifactId>cyclonedx-maven-plugin</artifactId>
#   <version>2.9.1</version>
# </plugin>`,
        installNotes: 'The CycloneDX Maven plugin requires no separate installation. Invoke directly with Maven coordinates. Requires Maven 3.6+ and Java 11+.',
        scanCommand: `mvn org.cyclonedx:cyclonedx-maven-plugin:makeAggregateBom`,
        scanExplainer: 'The <code>makeAggregateBom</code> goal generates a single SBOM covering all modules in a multi-module Maven build. For a single-module project, use <code>makeBom</code>. By default the plugin writes <code>target/bom.json</code> and <code>target/bom.xml</code>.',
        scanLanguage: 'bash',
        overview: 'The CycloneDX Maven Plugin is the official SBOM generator for Maven-based Java projects. It introspects the resolved Maven dependency graph and produces CycloneDX SBOM documents in both JSON and XML. It generates accurate package URLs (purl) in the format pkg:maven/{groupId}/{artifactId}@{version}.',
        whatItDoes: 'The plugin generates CycloneDX BOMs covering all goals: <strong>makeBom</strong> (per-module), <strong>makeAggregateBom</strong> (all modules combined), and <strong>makePackageBom</strong> (WAR/EAR packages). Each component includes groupId, artifactId, version, purl, hashes, licences, and scope.',
        prerequisites: [
            'Maven 3.6+',
            'Java 11+',
            'pom.xml with resolvable dependencies',
        ],
        sections: [
            {
                heading: 'Configuring in pom.xml',
                body: 'Add the plugin to pom.xml to generate SBOM automatically during the build.',
                code: `<plugin>
  <groupId>org.cyclonedx</groupId>
  <artifactId>cyclonedx-maven-plugin</artifactId>
  <version>2.9.1</version>
  <executions>
    <execution>
      <phase>package</phase>
      <goals><goal>makeAggregateBom</goal></goals>
    </execution>
  </executions>
  <configuration>
    <schemaVersion>1.6</schemaVersion>
    <outputFormat>json</outputFormat>
  </configuration>
</plugin>`,
                codeLanguage: 'xml',
                codeFilename: 'pom.xml',
            },
        ],
        advancedCommands: [
            { title: 'JSON output only', code: `mvn org.cyclonedx:cyclonedx-maven-plugin:makeAggregateBom -DoutputFormat=json` },
            { title: 'Specify spec version', code: `mvn org.cyclonedx:cyclonedx-maven-plugin:makeAggregateBom -DschemaVersion=1.6` },
        ],
        ciSnippet: `- name: Generate CycloneDX SBOM
  run: mvn org.cyclonedx:cyclonedx-maven-plugin:makeAggregateBom -DoutputFormat=json

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: cyclonedx-maven
    path: target/bom.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Dependency resolution fails', solution: 'Run mvn dependency:resolve first. Check network connectivity and repository configuration in settings.xml.' },
        ],
    },

    {
        name: 'CycloneDX Gradle Plugin',
        slug: 'cyclonedx-gradle',
        iconSlug: 'gradle',
        type: 'cli',
        formats: ['CycloneDX'],
        tagline: 'Official CycloneDX Gradle plugin generating consolidated SBOM from Gradle builds',
        description: 'Integrate the CycloneDX Gradle Plugin with Vulnesis. Generate a CycloneDX SBOM from your Gradle project, then upload to Vulnesis.',
        keywords: 'CycloneDX, Gradle, SBOM, BOM, Java, Kotlin, dependency scanning, Vulnesis',
        docsUrl: 'https://github.com/CycloneDX/cyclonedx-gradle-plugin',
        repoUrl: 'https://github.com/CycloneDX/cyclonedx-gradle-plugin',
        installMethod: 'binary',
        installCommand: `# Add to build.gradle (Groovy) or build.gradle.kts (Kotlin):
# plugins { id 'org.cyclonedx.bom' version '1.10.0' }`,
        installNotes: 'The CycloneDX Gradle plugin is applied to your build script via the plugins block. Gradle downloads it from the Gradle Plugin Portal automatically. Requires Gradle 7.0+ and Java 11+.',
        scanCommand: `./gradlew cyclonedxBom`,
        scanExplainer: 'The <code>cyclonedxBom</code> task generates a single, consolidated SBOM covering all subprojects. The SBOM is written to <code>build/reports/</code> in both JSON and XML by default.',
        scanLanguage: 'bash',
        overview: 'The CycloneDX Gradle Plugin is the official SBOM generator for Gradle-based JVM projects (Java, Kotlin, Groovy, Scala). It inspects all resolvable Gradle configurations and emits a CycloneDX document with accurate package URLs, hashes, and licence metadata.',
        whatItDoes: 'The plugin traverses the full Gradle dependency graph including transitive dependencies and records each component with its Maven coordinates, purl, hashes, and licence metadata from POM files.',
        prerequisites: [
            'Gradle 7.0+',
            'Java 11+',
        ],
        sections: [
            {
                heading: 'Configuring the plugin',
                body: 'Customise output format and spec version using the <code>cyclonedxBom</code> configuration block.',
                code: `// build.gradle.kts
plugins {
    id("org.cyclonedx.bom") version "1.10.0"
}

tasks.cyclonedxBom {
    setIncludeConfigs(listOf("runtimeClasspath"))
    setSchemaVersion("1.6")
    setOutputFormat("json")
}`,
                codeLanguage: 'kotlin',
                codeFilename: 'build.gradle.kts',
            },
        ],
        advancedCommands: [
            { title: 'Per-module SBOMs', code: `./gradlew cyclonedxDirectBom` },
        ],
        ciSnippet: `- name: Generate CycloneDX SBOM
  run: ./gradlew cyclonedxBom

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: cyclonedx-gradle
    path: build/reports/bom.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'cyclonedxBom task not found', solution: 'Ensure the plugin is applied in the correct build.gradle. Run ./gradlew tasks --all | grep cyclonedx to verify registration.' },
        ],
    },

    {
        name: 'CycloneDX Node Module',
        slug: 'cyclonedx-node',
        iconSlug: 'npm',
        type: 'cli',
        formats: ['CycloneDX'],
        tagline: 'Most accurate CycloneDX SBOM generator for npm projects, runnable via npx',
        description: 'Integrate the CycloneDX npm module with Vulnesis. Generate a CycloneDX SBOM from your npm project, then upload to Vulnesis.',
        keywords: 'CycloneDX, npm, Node.js, SBOM, BOM, JavaScript, dependency scanning, Vulnesis',
        docsUrl: 'https://github.com/CycloneDX/cyclonedx-node-npm',
        repoUrl: 'https://github.com/CycloneDX/cyclonedx-node-npm',
        installMethod: 'npx',
        installCommand: `# Run directly without install
npx @cyclonedx/cyclonedx-npm --help

# Or install globally
npm install -g @cyclonedx/cyclonedx-npm`,
        installNotes: '<code>@cyclonedx/cyclonedx-npm</code> is the current maintained CycloneDX npm SBOM generator (replacing the older <code>@cyclonedx/bom</code>). Requires Node.js 18+ and npm 8+. <code>node_modules</code> must be installed first.',
        scanCommand: `npx @cyclonedx/cyclonedx-npm --output-format JSON --output-file bom.json`,
        scanExplainer: 'The tool reads your installed <code>node_modules</code> tree and <code>package-lock.json</code> to build a precise dependency graph. <code>--output-format JSON</code> produces CycloneDX JSON. Without <code>--output-file</code>, output goes to stdout.',
        scanLanguage: 'bash',
        overview: 'The CycloneDX Node Module (<code>@cyclonedx/cyclonedx-npm</code>) is the official, most accurate SBOM generator for npm-based JavaScript and TypeScript projects. It uses npm\'s own dependency resolution APIs to produce a complete, deduplicated component inventory.',
        whatItDoes: 'The tool walks the resolved npm dependency tree (not just declared dependencies but the actual installed tree after deduplication) and records every unique component with its version, purl (pkg:npm/...), integrity hash, and declared licence.',
        prerequisites: [
            'Node.js 18+',
            'npm 8+',
            'node_modules installed (npm ci or npm install must have been run)',
        ],
        advancedCommands: [
            { title: 'Exclude dev dependencies', code: `npx @cyclonedx/cyclonedx-npm --omit dev --output-format JSON --output-file bom-prod.json` },
            { title: 'Flat component list', code: `npx @cyclonedx/cyclonedx-npm --flatten-components --output-format JSON --output-file bom.json` },
        ],
        ciSnippet: `- name: Install dependencies
  run: npm ci

- name: Generate CycloneDX SBOM
  run: npx @cyclonedx/cyclonedx-npm --omit dev --flatten-components --output-format JSON --output-file bom.json

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: cyclonedx-node
    path: bom.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Error: node_modules not found', solution: 'Run npm ci or npm install before invoking the SBOM generator. The tool requires node_modules to be present.' },
        ],
    },

    {
        name: 'CycloneDX Python',
        slug: 'cyclonedx-python',
        iconSlug: 'python',
        type: 'cli',
        formats: ['CycloneDX'],
        tagline: 'Official CycloneDX SBOM generator for Python projects, supporting pip, Poetry, and virtual environments',
        description: 'Integrate the CycloneDX Python tool with Vulnesis. Generate a CycloneDX SBOM from your Python project using uv or pip, then upload to Vulnesis.',
        keywords: 'CycloneDX, Python, SBOM, BOM, pip, Poetry, uv, dependency scanning, Vulnesis',
        docsUrl: 'https://cyclonedx-bom-tool.readthedocs.io/',
        repoUrl: 'https://github.com/CycloneDX/cyclonedx-python',
        installMethod: 'uv',
        installCommand: `# Recommended: run without global install
uv run --with cyclonedx-bom cyclonedx-py --help

# Or install globally
uv tool install cyclonedx-bom
# or: pip install cyclonedx-bom`,
        installNotes: 'The Python CycloneDX tool is published as <code>cyclonedx-bom</code> on PyPI. The CLI entry point is <code>cyclonedx-py</code>. Requires Python 3.9+.',
        scanCommand: `uv run --with cyclonedx-bom cyclonedx-py environment --output-format JSON --output-file bom.json`,
        scanExplainer: 'The <code>environment</code> subcommand scans the active Python virtual environment. Alternative subcommands: <code>requirements</code> (for requirements.txt files), <code>poetry</code> (for Poetry lock files), and <code>pipenv</code> (for Pipenv lock files).',
        scanLanguage: 'bash',
        overview: 'The CycloneDX Python SBOM Generator (<code>cyclonedx-bom</code>) is the official tool for generating CycloneDX SBOMs from Python projects. It supports multiple Python dependency management systems: pip requirements files, Poetry, Pipenv, PDM, and virtual environments.',
        whatItDoes: 'The tool inspects installed packages in the target environment, reads package metadata from each distribution, and generates a CycloneDX SBOM with purl (pkg:pypi/...), version, hashes, and licence information. Supports CycloneDX spec versions 1.4 through 1.6.',
        prerequisites: [
            'Python 3.9+',
            'uv, pip, or Poetry',
            'Virtual environment with project dependencies installed',
        ],
        sections: [
            {
                heading: 'Choosing the right subcommand',
                body: 'Use different subcommands based on what you have available in your CI pipeline.',
                code: `# From an installed virtual environment (most accurate)
uv run --with cyclonedx-bom cyclonedx-py environment --output-format JSON --output-file bom.json

# From a pip requirements file
uv run --with cyclonedx-bom cyclonedx-py requirements requirements.txt --output-format JSON --output-file bom.json

# From a Poetry lock file
uv run --with cyclonedx-bom cyclonedx-py poetry --output-format JSON --output-file bom.json`,
                codeLanguage: 'bash',
            },
        ],
        ciSnippet: `- name: Set up Python
  uses: actions/setup-python@v5
  with:
    python-version: '3.12'

- name: Install dependencies
  run: pip install -r requirements.txt

- name: Generate CycloneDX SBOM
  run: uv run --with cyclonedx-bom cyclonedx-py environment --output-format JSON --output-file bom.json

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: cyclonedx-python
    path: bom.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Module not found errors', solution: 'The environment subcommand reads the active Python virtualenv. Ensure the virtualenv is activated or use pip freeze > requirements.txt and use the requirements subcommand instead.' },
        ],
    },

    {
        name: 'CycloneDX PHP Composer',
        slug: 'cyclonedx-php',
        iconSlug: 'php',
        type: 'cli',
        formats: ['CycloneDX'],
        tagline: 'Official CycloneDX Composer plugin for generating SBOM from PHP projects',
        description: 'Integrate the CycloneDX PHP Composer plugin with Vulnesis. Generate a CycloneDX SBOM from your PHP Composer project and upload to Vulnesis.',
        keywords: 'CycloneDX, PHP, Composer, SBOM, BOM, dependency scanning, Vulnesis',
        docsUrl: 'https://github.com/CycloneDX/cyclonedx-php-composer',
        repoUrl: 'https://github.com/CycloneDX/cyclonedx-php-composer',
        installMethod: 'composer',
        installCommand: `composer require --dev cyclonedx/cyclonedx-php-composer`,
        installNotes: 'The plugin requires PHP 8.1+ and Composer 2.3+. After installation, the <code>CycloneDX:make-sbom</code> command becomes available. Note: the older command <code>composer make-bom</code> has been renamed to avoid conflicts.',
        scanCommand: `composer CycloneDX:make-sbom --output-format=JSON --output-file=bom.json`,
        scanExplainer: 'The <code>CycloneDX:make-sbom</code> command reads your <code>composer.lock</code> file and generates a CycloneDX SBOM. <code>--output-format=JSON</code> produces CycloneDX JSON. Use <code>--omit=dev</code> to exclude dev dependencies.',
        scanLanguage: 'bash',
        overview: 'The CycloneDX PHP Composer plugin is the official SBOM generator for PHP projects managed with Composer. It reads the <code>composer.lock</code> file to enumerate all direct and transitive dependencies and produces CycloneDX SBOM documents.',
        whatItDoes: 'The plugin generates CycloneDX SBOM documents from the Composer dependency tree. Each PHP package appears as a component with its purl (pkg:composer/...), version, SHA-1 hash, licence (from composer.json), and source URL.',
        prerequisites: [
            'PHP 8.1+',
            'Composer 2.3+',
            'vendor/ directory must exist (run composer install first)',
        ],
        advancedCommands: [
            { title: 'Exclude dev dependencies', code: `composer CycloneDX:make-sbom --omit=dev --output-format=JSON --output-file=bom.json` },
            { title: 'Validate SBOM after generation', code: `composer CycloneDX:make-sbom --validate --output-format=JSON --output-file=bom.json` },
        ],
        ciSnippet: `- name: Install PHP dependencies
  run: composer install --no-dev

- name: Generate CycloneDX SBOM
  run: composer CycloneDX:make-sbom --omit=dev --output-format=JSON --output-file=bom.json

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: cyclonedx-php
    path: bom.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Command "CycloneDX:make-sbom" not found', solution: 'Install with composer require --dev cyclonedx/cyclonedx-php-composer. After installation, run composer install to register the plugin. The older make-bom command is deprecated.' },
        ],
    },

    {
        name: 'CycloneDX Rust Cargo',
        slug: 'cyclonedx-rust',
        iconSlug: 'rust',
        type: 'cli',
        formats: ['CycloneDX'],
        tagline: 'Official CycloneDX SBOM generator for Rust Cargo projects',
        description: 'Integrate cargo-cyclonedx with Vulnesis. Generate a CycloneDX SBOM from your Rust Cargo project and upload to Vulnesis.',
        keywords: 'CycloneDX, Rust, Cargo, SBOM, BOM, cargo-cyclonedx, dependency scanning, Vulnesis',
        docsUrl: 'https://github.com/CycloneDX/cyclonedx-rust-cargo',
        repoUrl: 'https://github.com/CycloneDX/cyclonedx-rust-cargo',
        installMethod: 'cargo',
        installCommand: `cargo install cargo-cyclonedx`,
        installNotes: 'Install <code>cargo-cyclonedx</code> as a Cargo subcommand. After installation it is available as <code>cargo cyclonedx</code>. Requires Rust 1.70+ and Cargo.',
        scanCommand: `cargo cyclonedx --format json --output-cdx bom.json`,
        scanExplainer: '<code>cargo cyclonedx</code> reads <code>Cargo.lock</code> and the Cargo metadata API to build the full dependency graph. <code>--format json</code> produces CycloneDX JSON. Without <code>--output-cdx</code>, the tool writes files adjacent to each <code>Cargo.toml</code>.',
        scanLanguage: 'bash',
        overview: 'The <code>cargo-cyclonedx</code> crate is the official CycloneDX SBOM generator for Rust projects. It integrates with Cargo\'s metadata API to produce accurate component inventories. Package URLs use <code>pkg:cargo/</code> format and hashes match those in <code>Cargo.lock</code>.',
        whatItDoes: 'The tool traverses the Cargo workspace, evaluates build constraints and features, and produces a CycloneDX document listing every crate dependency. Each crate appears with its purl, SHA-256 hash (matching Cargo.lock), Cargo registry URL, and licence SPDX expression from Cargo.toml.',
        prerequisites: [
            'Rust 1.70+',
            'Cargo (bundled with Rust)',
            'cargo-cyclonedx installed via cargo install',
        ],
        advancedCommands: [
            { title: 'Generate for all workspace members', code: `cargo cyclonedx --all --format json` },
            { title: 'Include dev dependencies', code: `cargo cyclonedx --format json --include-dev --output-cdx bom.json` },
        ],
        ciSnippet: `- name: Install cargo-cyclonedx
  run: cargo install cargo-cyclonedx

- name: Generate CycloneDX SBOM
  run: cargo cyclonedx --format json --output-cdx bom.json

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: cyclonedx-rust
    path: bom.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'cargo: No such subcommand: cyclonedx', solution: 'Ensure ~/.cargo/bin is in PATH: export PATH="$HOME/.cargo/bin:$PATH". Verify with which cargo-cyclonedx.' },
        ],
    },

    {
        name: 'CycloneDX .NET',
        slug: 'cyclonedx-dotnet',
        iconSlug: 'dotnet',
        type: 'cli',
        formats: ['CycloneDX'],
        tagline: 'Official CycloneDX .NET global tool for generating SBOM from NuGet projects',
        description: 'Integrate CycloneDX .NET with Vulnesis. Generate a CycloneDX SBOM from your .NET/C# NuGet project and upload to Vulnesis.',
        keywords: 'CycloneDX, .NET, C#, NuGet, SBOM, BOM, dotnet tool, dependency scanning, Vulnesis',
        docsUrl: 'https://github.com/CycloneDX/cyclonedx-dotnet',
        repoUrl: 'https://github.com/CycloneDX/cyclonedx-dotnet',
        installMethod: 'dotnet',
        installCommand: `dotnet tool install --global CycloneDX`,
        installNotes: 'Install the CycloneDX .NET tool globally using the .NET CLI. After installation, the tool is available as <code>dotnet-CycloneDX</code>. Requires .NET 6.0+ SDK. Add <code>~/.dotnet/tools</code> to PATH if not auto-configured.',
        scanCommand: `dotnet-CycloneDX . -o . -json`,
        scanExplainer: 'The first argument is the project directory or .sln file. <code>-o .</code> writes the SBOM to the current directory as <code>bom.json</code>. <code>-json</code> selects JSON output. The tool reads all .csproj files, resolves NuGet packages from project.assets.json, and generates the dependency graph. Run <code>dotnet restore</code> first.',
        scanLanguage: 'bash',
        overview: 'The CycloneDX .NET global tool generates CycloneDX SBOMs for .NET projects and solutions. It resolves NuGet package dependencies from <code>project.assets.json</code> (generated by <code>dotnet restore</code>) and produces a complete component inventory. Supports single projects, multi-project solutions, .NET Core, .NET 5+, and .NET Framework.',
        whatItDoes: 'The tool reads every .csproj file, resolves the NuGet dependency graph from restored assets, and emits a CycloneDX SBOM with purl (pkg:nuget/...) for each package. Package metadata including licence URL, project URL, and description is fetched from NuGet.org.',
        prerequisites: [
            '.NET 6.0+ SDK',
            'dotnet restore must have been run (project.assets.json must exist)',
        ],
        advancedCommands: [
            { title: 'Scan a specific .sln file', code: `dotnet-CycloneDX MyApp.sln -o ./sbom -json` },
            { title: 'Specify CycloneDX spec version', code: `dotnet-CycloneDX . -o . -json -sv 1.6` },
        ],
        ciSnippet: `- name: Setup .NET
  uses: actions/setup-dotnet@v4
  with:
    dotnet-version: '8.0.x'

- name: Restore dependencies
  run: dotnet restore

- name: Install CycloneDX .NET tool
  run: dotnet tool install --global CycloneDX

- name: Generate SBOM
  run: dotnet-CycloneDX . -o . -json

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: cyclonedx-dotnet
    path: bom.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'dotnet-CycloneDX: command not found', solution: 'After dotnet tool install --global CycloneDX, ensure ~/.dotnet/tools is in PATH: export PATH="$HOME/.dotnet/tools:$PATH".' },
            { title: 'project.assets.json not found', solution: 'Run dotnet restore before running the SBOM generator. project.assets.json is generated in the obj/ directory during restore.' },
        ],
    },

    {
        name: 'CycloneDX Go Module',
        slug: 'cyclonedx-go',
        iconSlug: 'go',
        type: 'cli',
        formats: ['CycloneDX'],
        tagline: 'Official CycloneDX SBOM generator for Go modules using go.sum-compatible hashing',
        description: 'Integrate cyclonedx-gomod with Vulnesis. Generate a CycloneDX SBOM from your Go module project and upload to Vulnesis.',
        keywords: 'CycloneDX, Go, gomod, SBOM, BOM, dependency scanning, Vulnesis',
        docsUrl: 'https://github.com/CycloneDX/cyclonedx-gomod',
        repoUrl: 'https://github.com/CycloneDX/cyclonedx-gomod',
        installMethod: 'go',
        installCommand: `go install github.com/CycloneDX/cyclonedx-gomod/cmd/cyclonedx-gomod@latest`,
        installNotes: 'Requires Go 1.21+. The binary is placed in <code>$GOPATH/bin</code>, which must be in PATH.',
        scanCommand: `cyclonedx-gomod app -json -output bom.json .`,
        scanExplainer: 'The <code>app</code> subcommand generates an SBOM that includes only the modules actually compiled into the application, excluding test-only modules. <code>-json</code> selects JSON output. The final argument is the module root directory.',
        scanLanguage: 'bash',
        overview: 'cyclonedx-gomod is the official CycloneDX SBOM generator for Go modules. It uses Go\'s <code>go list -json</code> and module metadata APIs. The tool uses Go\'s own hash algorithm (based on go.sum) for component hashes, ensuring the hashes match those in <code>go.sum</code>.',
        whatItDoes: 'cyclonedx-gomod offers three subcommands: <strong>app</strong> (binary dependencies only, build constraints evaluated), <strong>mod</strong> (all module dependencies, no constraint filtering), and <strong>bin</strong> (extract SBOM from a compiled Go binary). The app subcommand is recommended for security and compliance.',
        prerequisites: [
            'Go 1.21+',
            '$GOPATH/bin in PATH',
            'go.mod and go.sum present',
        ],
        advancedCommands: [
            { title: 'Generate SBOM for all modules in go.mod', code: `cyclonedx-gomod mod -json -output bom.json .` },
            { title: 'Extract SBOM from compiled binary', code: `cyclonedx-gomod bin -json -output bom.json ./path/to/binary` },
            { title: 'Include licence detection', code: `cyclonedx-gomod app -licenses -json -output bom.json .` },
        ],
        ciSnippet: `- name: Setup Go
  uses: actions/setup-go@v6
  with:
    go-version: stable

- name: Install cyclonedx-gomod
  run: go install github.com/CycloneDX/cyclonedx-gomod/cmd/cyclonedx-gomod@latest

- name: Generate CycloneDX SBOM
  run: cyclonedx-gomod app -json -output bom.json .

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: cyclonedx-go
    path: bom.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'cyclonedx-gomod: command not found', solution: 'Ensure $GOPATH/bin is in PATH: export PATH="$PATH:$(go env GOPATH)/bin".' },
        ],
    },

    {
        name: 'CycloneDX Ruby Gem',
        slug: 'cyclonedx-ruby',
        iconSlug: 'ruby',
        type: 'cli',
        formats: ['CycloneDX'],
        tagline: 'Official CycloneDX SBOM generator for Ruby projects using Gemfile.lock',
        description: 'Integrate the CycloneDX Ruby gem with Vulnesis. Generate a CycloneDX SBOM from your Ruby Bundler project and upload to Vulnesis.',
        keywords: 'CycloneDX, Ruby, gem, Bundler, SBOM, BOM, Gemfile, dependency scanning, Vulnesis',
        docsUrl: 'https://github.com/CycloneDX/cyclonedx-ruby-gem',
        repoUrl: 'https://github.com/CycloneDX/cyclonedx-ruby-gem',
        installMethod: 'gem',
        installCommand: `gem install cyclonedx-ruby`,
        installNotes: 'Requires Ruby 3.0+ and Bundler 2.3+. Run from the directory containing your <code>Gemfile.lock</code>. If no Gemfile.lock exists, run <code>bundle install</code> first.',
        scanCommand: `cyclonedx-ruby --path . --output bom.json --format JSON`,
        scanExplainer: 'The tool reads the <code>Gemfile.lock</code> in the specified path and generates a CycloneDX SBOM. <code>--format JSON</code> produces CycloneDX JSON (default is XML). The SBOM includes each gem\'s purl, version, SHA-256 hash from the lockfile, and licence.',
        scanLanguage: 'bash',
        overview: 'The CycloneDX Ruby Gem is the official SBOM generator for Ruby projects managed with Bundler. It reads the <code>Gemfile.lock</code> file (the authoritative record of all resolved gems including transitive dependencies) and produces a CycloneDX document.',
        whatItDoes: 'The tool scans Gemfile.lock to enumerate all gems, fetches gemspec metadata from installed gems in the local gem cache, and produces a CycloneDX SBOM. Each gem appears with its purl, version, hash, and SPDX licence expression.',
        prerequisites: [
            'Ruby 3.0+',
            'Bundler 2.3+',
            'Gemfile.lock present (run bundle install first)',
        ],
        advancedCommands: [
            { title: 'Generate XML output', code: `cyclonedx-ruby --path . --output bom.xml --format XML` },
            { title: 'Specify CycloneDX spec version', code: `cyclonedx-ruby --path . --output bom.json --format JSON --schema-version 1.6` },
        ],
        ciSnippet: `- name: Set up Ruby
  uses: ruby/setup-ruby@v1
  with:
    ruby-version: '3.3'
    bundler-cache: true

- name: Install CycloneDX Ruby gem
  run: gem install cyclonedx-ruby

- name: Generate CycloneDX SBOM
  run: cyclonedx-ruby --path . --output bom.json --format JSON

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: cyclonedx-ruby
    path: bom.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'Gemfile.lock not found', solution: 'Run bundle install in your project directory. Commit Gemfile.lock to version control, lockfiles should be committed for applications.' },
        ],
    },

    {
        name: 'Docker Scout SBOM',
        slug: 'docker-scout-sbom',
        iconSlug: 'docker',
        type: 'cli',
        formats: ['SPDX', 'CycloneDX'],
        tagline: 'Docker Scout SBOM generation for container images',
        description: 'Generate CycloneDX or SPDX SBOMs from container images using Docker Scout sbom command and upload to Vulnesis.',
        keywords: 'Docker Scout, SBOM, CycloneDX, SPDX, container image, Vulnesis',
        docsUrl: 'https://docs.docker.com/reference/cli/docker/scout/sbom/',
        installMethod: 'binary',
        installCommand: `# Docker Scout is included in Docker Desktop and Docker Engine 24.0+
docker scout version

# Or install the CLI plugin
curl -fsSL https://raw.githubusercontent.com/docker/scout-cli/main/install.sh | sh`,
        installNotes: 'Docker Scout CLI is available as part of Docker Desktop or as a standalone plugin. The <code>docker scout sbom</code> subcommand generates SBOMs in CycloneDX or SPDX format from container images.',
        scanCommand: `# Generate CycloneDX SBOM from container image
docker scout sbom myimage:latest --format cyclonedx --output scout-sbom.cdx.json

# Generate SPDX SBOM
docker scout sbom myimage:latest --format spdx-json --output scout-sbom.spdx.json`,
        scanExplainer: '<code>docker scout sbom</code> analyses the container image layers and generates an SBOM in the specified format. <code>--format cyclonedx</code> or <code>--format spdx-json</code> controls the output format. Upload the generated SBOM to Vulnesis.',
        scanLanguage: 'bash',
        overview: 'Docker Scout includes dedicated SBOM generation via <code>docker scout sbom</code>. It provides the SBOM view of a container image, listing all detected components in CycloneDX or SPDX format. This is complementary to the <code>docker scout cves</code> vulnerability scanning command.',
        whatItDoes: 'Docker Scout analyses container image layers to identify installed packages (OS packages and language ecosystem packages) and produces a structured SBOM in CycloneDX JSON or SPDX JSON format. The SBOM includes component names, versions, purls, and checksums.',
        prerequisites: [
            'Docker Engine 24.0+ or Docker Desktop',
            'Docker Hub account (for Scout features)',
        ],
        advancedCommands: [
            { title: 'Output to stdout (for piping)', code: 'docker scout sbom myimage:latest --format cyclonedx' },
        ],
        ciSnippet: `- name: Generate SBOM with Docker Scout
  run: docker scout sbom myapp:\${{ github.sha }} --format cyclonedx --output scout-sbom.cdx.json

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: docker-scout-sbom
    path: scout-sbom.cdx.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'docker scout sbom not found', solution: 'Install the Docker Scout CLI plugin: curl -fsSL https://raw.githubusercontent.com/docker/scout-cli/main/install.sh | sh.' },
        ],
    },

    {
        name: 'GitHub SBOM Export',
        slug: 'github-sbom',
        iconSlug: 'github',
        type: 'saas',
        formats: ['SPDX'],
        tagline: 'GitHub\'s built-in SPDX SBOM export from the dependency graph, zero configuration required',
        description: 'Export SPDX SBOMs from any GitHub repository\'s dependency graph using the REST API or gh CLI. No build required: GitHub generates SBOMs from your existing Dependabot dependency graph.',
        keywords: 'GitHub, SBOM, SPDX, dependency graph, Dependabot, Vulnesis',
        docsUrl: 'https://docs.github.com/en/rest/dependency-graph/sboms',
        overview: 'GitHub automatically generates SPDX SBOMs from its Dependency Graph feature for every repository that has Dependency Graph enabled. The Dependency Graph is populated by Dependabot, repository manifests (package.json, requirements.txt, go.mod, etc.), and optionally the GitHub Dependency Submission API for build-time dependency tracking.',
        whatItDoes: 'The GitHub SBOM export endpoint returns a complete SPDX 2.3 JSON document listing all detected dependencies from the Dependency Graph. The SBOM includes component names, versions, package URLs (purls), licences, and SPDX relationships. No additional tools or configuration are needed. GitHub generates the SBOM from the existing Dependency Graph data.',
        prerequisites: [
            'GitHub repository with Dependency Graph enabled (Settings → Code security → Dependency graph)',
            'GitHub token with security_events or repo scope, or GITHUB_TOKEN in Actions',
            'gh CLI installed for command-line export',
        ],
        saasExportSteps: [
            'Ensure Dependency Graph is enabled: Settings → Code security → Dependency graph → Enable.',
            'Via the GitHub UI: Insights → Dependency graph → Export SBOM.',
            'Via the REST API: GET https://api.github.com/repos/{owner}/{repo}/dependency-graph/sbom',
            'Via the gh CLI: gh api /repos/{owner}/{repo}/dependency-graph/sbom > sbom.spdx.json',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Export SBOM using gh CLI
gh api /repos/{owner}/{repo}/dependency-graph/sbom \
  > sbom.spdx.json

# Export using curl
curl -L \
  -H "Authorization: Bearer \${GITHUB_TOKEN}" \
  -H "Accept: application/vnd.github+json" \
  https://api.github.com/repos/{owner}/{repo}/dependency-graph/sbom \
  -o sbom.spdx.json

# Upload to Vulnesis
vulnesis upload --file sbom.spdx.json`,
        ciSnippet: `- name: Export GitHub dependency SBOM
  run: |
    gh api "/repos/\${{ github.repository }}/dependency-graph/sbom" \
      > sbom.spdx.json
  env:
    GH_TOKEN: \${{ secrets.GITHUB_TOKEN }}

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: github-sbom
    path: sbom.spdx.json
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'API returns 404 or empty SBOM', solution: 'Dependency Graph must be enabled in repository settings. For private repos, it requires at least a GitHub Free plan. If empty, push a commit with recognisable manifest files (package.json, requirements.txt) to trigger dependency detection.' },
            { title: 'SBOM missing expected dependencies', solution: 'GitHub\'s Dependency Graph detects from manifest and lock files. Build-time-only dependencies without a lockfile may be absent. Use the GitHub Dependency Submission API to submit build-time dependencies programmatically.' },
        ],
    },

    // ── Compliance & Policy Engines ────────────────────────────────────


    {
        name: 'OPA',
        slug: 'opa',
        iconSlug: 'opa',
        type: 'cli',
        formats: ['JSON', 'SARIF'],
        tagline: 'Open Policy Agent: evaluate Rego policies against any JSON input and output results via conftest',
        description: 'Integrate Open Policy Agent (OPA) with Vulnesis. Write Rego policies, evaluate them against Kubernetes manifests, Terraform plans, or any JSON/YAML configuration with conftest, and upload results.',
        keywords: 'OPA, Open Policy Agent, Rego, conftest, policy as code, Kubernetes, Terraform, SARIF, Vulnesis',
        docsUrl: 'https://www.openpolicyagent.org/docs/latest/',
        repoUrl: 'https://github.com/open-policy-agent/opa',
        installMethod: 'binary',
        installCommand: `# OPA binary
curl -L -o opa https://openpolicyagent.org/downloads/latest/opa_linux_amd64_static
chmod +x opa && sudo mv opa /usr/local/bin/

# conftest (wraps OPA for structured config testing with SARIF output)
brew install conftest
# or
curl -L https://github.com/open-policy-agent/conftest/releases/latest/download/conftest_Linux_x86_64.tar.gz | tar xz && sudo mv conftest /usr/local/bin/`,
        installNotes: 'OPA is a single static binary. <strong>conftest</strong> is the recommended wrapper for CI use: it runs OPA policies against structured config files (Kubernetes YAML, Terraform JSON, Dockerfile, etc.) and supports SARIF output via <code>--output sarif</code>.',
        scanCommand: `conftest test --policy ./policy --output sarif . > opa-results.sarif`,
        scanExplainer: 'The <code>conftest test</code> command reads all YAML/JSON/Dockerfile/HCL files in the current directory, evaluates them against Rego policies in the <code>./policy</code> directory, and outputs violations as SARIF. Redirect stdout to capture the SARIF file.',
        scanLanguage: 'bash',
        overview: 'Open Policy Agent (OPA) is a CNCF graduated policy engine that provides a unified framework for enforcing policies across your stack. Policies are written in Rego, a purpose-built declarative language. OPA evaluates policies locally at high speed, making it suitable for CI pipeline gate checks. conftest is the standard CLI wrapper that brings OPA policy evaluation to structured config files.',
        whatItDoes: 'OPA evaluates Rego rules against JSON/YAML input and returns structured JSON output listing policy violations, warnings, and exceptions. When used via conftest, results are presented as test pass/fail with optional SARIF export. Policies can enforce naming conventions, security baselines, label requirements, resource limits, and any custom rule expressible in Rego.',
        prerequisites: [
            'OPA binary or conftest installed',
            'Rego policy files in ./policy directory',
            'Input files (YAML, JSON, HCL, Dockerfile) to test',
        ],
        sections: [
            {
                heading: 'Writing a Rego policy',
                body: 'Rego policies are placed in .rego files in the policy/ directory. deny rules produce failures, warn rules produce warnings. The input object contains the parsed YAML/JSON being tested.',
                code: `# policy/kubernetes-security.rego
package main

deny[msg] {
  input.kind == "Deployment"
  container := input.spec.template.spec.containers[_]
  not container.securityContext.runAsNonRoot
  msg := sprintf("Container '%s' must set runAsNonRoot: true", [container.name])
}`,
                codeLanguage: 'rego',
                codeFilename: 'policy/kubernetes-security.rego',
            },
        ],
        advancedCommands: [
            { title: 'Test against a Terraform plan JSON', code: `terraform plan -out=tfplan && terraform show -json tfplan > tfplan.json
conftest test --policy ./policy --input json tfplan.json --output sarif > opa-tf.sarif` },
            { title: 'Raw OPA evaluation', code: `opa eval -i input.json -d policy/ 'data.main.deny' --format json` },
        ],
        ciSnippet: `- name: Install conftest
  run: |
    curl -L https://github.com/open-policy-agent/conftest/releases/latest/download/conftest_Linux_x86_64.tar.gz | tar xz
    sudo mv conftest /usr/local/bin/

- name: Run OPA policy tests
  run: conftest test --policy ./policy --output sarif . > opa-results.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: opa
    path: opa-results.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'conftest: no policies found', solution: 'By default conftest looks for .rego files in the ./policy directory. Specify a different path with --policy /path/to/policies. Run conftest test --trace to see which files are loaded.' },
            { title: 'SARIF output missing rule descriptions', solution: 'Add metadata annotations to your Rego policies using the # METADATA annotation block introduced in OPA 0.40+.' },
        ],
    },

    {
        name: 'Gatekeeper',
        slug: 'gatekeeper',
        iconSlug: 'kubernetes',
        type: 'saas',
        formats: ['JSON'],
        tagline: 'OPA-powered Kubernetes admission controller for runtime policy enforcement and compliance auditing',
        description: 'Integrate OPA Gatekeeper with Vulnesis. Deploy Gatekeeper to your Kubernetes cluster, export audit violations as JSON, and upload policy findings to Vulnesis.',
        keywords: 'Gatekeeper, OPA, Kubernetes, admission controller, policy enforcement, audit, JSON, Vulnesis',
        docsUrl: 'https://open-policy-agent.github.io/gatekeeper/website/',
        repoUrl: 'https://github.com/open-policy-agent/gatekeeper',
        overview: 'OPA Gatekeeper is a Kubernetes admission controller that enforces OPA-based policies at the API server level. Beyond admission control, Gatekeeper\'s audit controller periodically scans all existing resources against active constraints and stores violations in each Constraint\'s status field, enabling compliance reporting on already-deployed workloads.',
        whatItDoes: 'Gatekeeper policies are defined as ConstraintTemplates (Rego logic) and Constraints (parameters/targets). Violations from both admission and audit are stored in-cluster as Kubernetes objects and accessible via kubectl or the Kubernetes API as JSON. Export audit results for Vulnesis ingestion.',
        prerequisites: [
            'Kubernetes cluster (1.19+)',
            'kubectl with cluster-admin or security-auditor permissions',
        ],
        saasExportSteps: [
            'Install Gatekeeper: kubectl apply -f https://raw.githubusercontent.com/open-policy-agent/gatekeeper/release-3.17/deploy/gatekeeper.yaml',
            'Deploy ConstraintTemplates and Constraints (use the Gatekeeper Library for pre-built policies).',
            'Wait for the audit controller to run (every 60 seconds by default).',
            'List all constraints and violations: kubectl get constraints -A -o json',
            'Extract violation details and upload to Vulnesis.',
        ],
        saasExportCommand: `# Export all Gatekeeper constraint violations as JSON
kubectl get constraints -A -o json \
  | jq '[.items[] | {
      constraint: .metadata.name,
      kind: .kind,
      violations: (.status.violations // []) | map({
        resource: .name,
        namespace: .namespace,
        message: .message
      })
    }]' > gatekeeper-violations.json

vulnesis upload --file gatekeeper-violations.json`,
        ciSnippet: `- name: Export Gatekeeper violations
  run: |
    kubectl get constraints -A -o json \
      | jq '[.items[] | {constraint: .metadata.name, violations: (.status.violations // [])}]' \
      > gatekeeper-violations.json

- name: Upload to Vulnesis
  run: vulnesis upload --file gatekeeper-violations.json`,
        troubleshooting: [
            { title: 'No violations shown even though policies are active', solution: 'The audit controller runs on a schedule (default: 60 seconds). After deploying constraints, wait at least 2 minutes. Check: kubectl logs -n gatekeeper-system deployment/gatekeeper-controller-manager.' },
            { title: 'ConstraintTemplate fails to install', solution: 'Gatekeeper requires CRDs to be fully established before ConstraintTemplates can be applied. Wait until all CRDs show ESTABLISHED state: kubectl get crd | grep gatekeeper.' },
        ],
    },

    {
        name: 'Kyverno',
        slug: 'kyverno',
        iconSlug: 'kubernetes',
        type: 'cli',
        formats: ['JSON', 'SARIF'],
        tagline: 'Kubernetes-native policy engine with CLI scanning and policy report generation',
        description: 'Integrate Kyverno with Vulnesis. Use the Kyverno CLI to validate Kubernetes manifests against policies offline, generate policy reports, and upload findings to Vulnesis.',
        keywords: 'Kyverno, Kubernetes, policy engine, CLI, policy reports, JSON, Vulnesis',
        docsUrl: 'https://kyverno.io/docs/',
        repoUrl: 'https://github.com/kyverno/kyverno',
        installMethod: 'binary',
        installCommand: `# Via Homebrew
brew install kyverno

# Via Krew (kubectl plugin manager)
kubectl krew install kyverno

# Download binary
curl -LO https://github.com/kyverno/kyverno/releases/latest/download/kyverno-cli_linux_x86_64.tar.gz
tar xvf kyverno-cli_linux_x86_64.tar.gz && sudo mv kyverno /usr/local/bin/`,
        installNotes: 'The Kyverno CLI is a standalone binary separate from the in-cluster Kyverno controller. Use it for offline manifest validation in CI pipelines without needing a running Kubernetes cluster.',
        scanCommand: `kyverno apply ./policies/ --resource ./manifests/ --policy-report -o json > kyverno-report.json`,
        scanExplainer: 'The <code>kyverno apply</code> command validates Kubernetes resources against Kyverno policies offline. <code>--resource</code> points to manifest files. <code>--policy-report</code> generates output in PolicyReport format. <code>-o json</code> produces JSON output. No cluster connection required.',
        scanLanguage: 'bash',
        overview: 'Kyverno is a Kubernetes-native policy engine where policies are written as Kubernetes resources (no Rego required) using familiar YAML syntax. The Kyverno CLI enables offline policy testing in CI pipelines, generating PolicyReport resources that summarise pass/fail results per resource.',
        whatItDoes: 'Kyverno policies enforce naming conventions, security contexts, required labels, resource limits, network policies, and hundreds of other Kubernetes configuration requirements. The CLI applies policies to manifests and outputs a PolicyReport listing each resource, each policy evaluated, and whether it passed or failed.',
        prerequisites: [
            'Kyverno CLI installed',
            'Kyverno policy files (YAML) in ./policies/ directory',
            'Kubernetes manifest files (YAML) in ./manifests/ directory',
        ],
        advancedCommands: [
            { title: 'Validate a specific manifest', code: `kyverno apply ./policies/ --resource deployment.yaml --policy-report` },
            { title: 'Use Kyverno policy library', code: `git clone https://github.com/kyverno/policies
kyverno apply ./policies/pod-security/baseline/ --resource ./manifests/ --policy-report` },
        ],
        ciSnippet: `- name: Install Kyverno CLI
  run: |
    curl -LO https://github.com/kyverno/kyverno/releases/latest/download/kyverno-cli_linux_x86_64.tar.gz
    tar xvf kyverno-cli_linux_x86_64.tar.gz && sudo mv kyverno /usr/local/bin/

- name: Validate Kubernetes manifests
  run: kyverno apply ./policies/ --resource ./manifests/ --policy-report -o json > kyverno-report.json

- name: Upload to Vulnesis
  run: vulnesis upload --file kyverno-report.json`,
        troubleshooting: [
            { title: 'No violations shown even when manifests violate policies', solution: 'Ensure the resource files are valid Kubernetes YAML with apiVersion, kind, metadata, and spec. Run kyverno apply with --detailed-results to see per-rule evaluation.' },
            { title: 'Policy file not recognised', solution: 'Kyverno policy files must have apiVersion: kyverno.io/v1 and kind: ClusterPolicy or Policy. Download policies from the official kyverno/policies repository as a reference.' },
        ],
    },

    {
        name: 'Conftest',
        slug: 'conftest',
        iconSlug: 'opa',
        type: 'cli',
        language: 'OPA Rego (YAML/JSON/HCL/INI/TOML)',
        formats: ['SARIF', 'JSON'],
        tagline: 'Test any config file against OPA Rego policies with SARIF output',
        description: 'Integrate Conftest with Vulnesis. Write OPA Rego policies to enforce standards on Kubernetes, Terraform, Dockerfile, GitHub Actions, or any structured config format. Export test results as SARIF.',
        keywords: 'Conftest, OPA, Rego, policy, SARIF, Kubernetes, Terraform, Dockerfile, Vulnesis',
        docsUrl: 'https://www.conftest.dev/',
        repoUrl: 'https://github.com/open-policy-agent/conftest',
        installMethod: 'go',
        installCommand: `# Homebrew (macOS/Linux)
brew install conftest

# Binary download
curl -L https://github.com/open-policy-agent/conftest/releases/latest/download/conftest_Linux_x86_64.tar.gz | tar xz
sudo mv conftest /usr/local/bin/`,
        installNotes: 'Conftest is a Go binary. The Homebrew install is simplest on developer machines. For CI without Homebrew, use the binary download. Conftest auto-detects file format from extension. YAML, JSON, TOML, INI, HCL, CUE, Dockerfile, and more are supported natively.',
        scanCommand: `conftest test \
  --output sarif \
  --policy policy/ \
  config.yaml \
  > conftest.sarif`,
        scanExplainer: 'Conftest reads config files and evaluates them against Rego policies in the <code>--policy</code> directory (default: <code>policy/</code>). <code>--output sarif</code> produces SARIF v2.1.0. Multiple config files can be passed as arguments. Failing <code>deny</code> rules produce SARIF results.',
        scanLanguage: 'bash',
        overview: 'Conftest is an OPA-powered CLI for testing structured configuration files against Rego policies. Unlike domain-specific linters, Conftest is format-agnostic, the same workflow applies to Kubernetes YAML, Terraform plans (JSON), GitHub Actions workflows, Dockerfiles, and any config format. Policies are plain Rego files that you write and maintain.',
        whatItDoes: 'Conftest parses each input file and evaluates your Rego <code>deny</code>, <code>warn</code>, and <code>violation</code> rules against it. A <code>deny</code> rule produces a test failure; a <code>warn</code> rule produces a warning that does not fail the test. You can combine policies across different config types in a single run.',
        prerequisites: [
            'Rego policy files in a policy/ directory',
            'Config files to test (YAML, JSON, Dockerfile, HCL, TOML)',
        ],
        sections: [
            {
                heading: 'Writing your first policy',
                body: 'Rego policies for Conftest live in the <code>policy/</code> directory. A <code>deny</code> rule produces a failure. The <code>input</code> variable contains the parsed config file.',
                code: `# policy/kubernetes.rego
package main

deny[msg] {
  input.kind == "Deployment"
  not input.spec.template.spec.securityContext.runAsNonRoot
  msg := sprintf("Deployment %s must set runAsNonRoot: true", [input.metadata.name])
}`,
                codeLanguage: 'rego',
            },
        ],
        advancedCommands: [
            { title: 'Test multiple file types', code: `conftest test --output sarif --policy policy/ k8s/*.yaml terraform/plan.json Dockerfile > conftest.sarif` },
            { title: 'JSON output for scripting', code: `conftest test --output json --policy policy/ config.yaml > conftest.json` },
            { title: 'Pull remote policies', code: `conftest pull ghcr.io/my-org/policies:latest` },
        ],
        ciSnippet: `- name: Install Conftest
  run: |
    curl -L https://github.com/open-policy-agent/conftest/releases/latest/download/conftest_Linux_x86_64.tar.gz | tar xz
    sudo mv conftest /usr/local/bin/

- name: Test configs with OPA policies
  run: conftest test --output sarif --policy policy/ k8s/ > conftest.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: conftest
    path: conftest.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'No output / empty SARIF', solution: 'Conftest requires at least one Rego file with a deny or warn rule. Run conftest test --trace to see evaluation steps.' },
            { title: 'File format not recognised', solution: 'Conftest detects format from extension. For non-standard extensions, use --parser to specify: --parser yaml, --parser json, --parser hcl2.' },
        ],
    },

    {
        name: 'Datree',
        slug: 'datree',
        iconSlug: 'datree',
        type: 'saas',
        formats: ['JSON', 'JUnit'],
        tagline: 'Kubernetes misconfiguration prevention CLI with 100+ built-in rules and offline mode',
        description: 'Integrate Datree with Vulnesis. Scan Kubernetes manifests for misconfigurations and security issues, output results as JSON, and upload to Vulnesis.',
        keywords: 'Datree, Kubernetes, misconfiguration, policy, CLI, JSON, Vulnesis',
        docsUrl: 'https://hub.datree.io/',
        repoUrl: 'https://github.com/datreeio/datree',
        installMethod: 'binary',
        installCommand: `# Homebrew
brew tap datreeio/datree && brew install datree

# Shell script
curl https://get.datree.io | /bin/bash`,
        installNotes: 'Datree is a standalone CLI binary. Note: The commercial cloud backend was shut down in July 2023, but Datree continues to function in standalone/offline mode. All 100+ built-in rules are available locally.',
        scanCommand: `datree test ./manifests/*.yaml --output json 2>&1 | tee datree-report.json`,
        scanExplainer: '<code>datree test</code> validates Kubernetes YAML files with three passes: YAML syntax validation, Kubernetes schema validation, and policy rule evaluation. <code>--output json</code> produces machine-readable JSON. Use <code>--offline</code> flag for air-gapped environments.',
        scanLanguage: 'bash',
        overview: 'Datree is a Kubernetes misconfiguration prevention tool that checks manifests against 100+ built-in rules covering workload security, high availability, NSA hardening guidelines, ArgoCD best practices, and more. While the commercial SaaS backend was discontinued in mid-2023, the CLI remains fully functional in offline mode.',
        whatItDoes: 'Datree checks Kubernetes manifests for misconfigurations like missing resource limits, containers running as root, missing liveness/readiness probes, deprecated API versions, and security policy violations. Output as JSON enables integration with Vulnesis for tracking Kubernetes security findings.',
        prerequisites: [
            'Datree CLI installed',
            'Kubernetes YAML manifests to test',
        ],
        advancedCommands: [
            { title: 'Scan with specific Kubernetes schema version', code: `datree test ./manifests/*.yaml --schema-version 1.28.0 --output json` },
            { title: 'Scan Helm chart output', code: `helm template my-app ./charts/my-app | datree test - --output json` },
        ],
        ciSnippet: `- name: Install Datree
  run: curl https://get.datree.io | /bin/bash

- name: Scan Kubernetes manifests
  run: datree test ./manifests/*.yaml --output json > datree-report.json || true

- name: Upload to Vulnesis
  run: vulnesis upload --file datree-report.json`,
        troubleshooting: [
            { title: 'Cloud connection errors', solution: 'Since July 2023, the Datree SaaS backend is offline. Add DATREE_TOKEN="" environment variable or use --offline mode. The CLI evaluates all 100+ built-in rules locally without cloud connectivity.' },
            { title: 'No output for certain YAML files', solution: 'Datree skips files that are not valid Kubernetes resource manifests. Ensure files have apiVersion/kind structure. Use --verbose to see which files are processed.' },
        ],
    },

    {
        name: 'Polaris',
        slug: 'polaris',
        iconSlug: 'polaris',
        type: 'cli',
        language: 'Kubernetes (YAML/Helm)',
        formats: ['JSON'],
        tagline: 'Kubernetes best practices validator: catches security, reliability, and efficiency issues in manifests',
        description: 'Integrate Polaris with Vulnesis. Audit Kubernetes YAML manifests and Helm charts for security vulnerabilities, reliability risks, and efficiency problems before they reach your cluster.',
        keywords: 'Polaris, Kubernetes, K8s, security, JSON, best practices, Helm, Vulnesis',
        docsUrl: 'https://polaris.docs.fairwinds.com/',
        repoUrl: 'https://github.com/FairwindsOps/polaris',
        installMethod: 'binary',
        installCommand: `# Homebrew (macOS/Linux)
brew tap FairwindsOps/tap
brew install FairwindsOps/tap/polaris

# Binary download
curl -L https://github.com/FairwindsOps/polaris/releases/latest/download/polaris_linux_amd64.tar.gz | tar xz
sudo mv polaris /usr/local/bin/`,
        installNotes: 'Polaris is a Go binary with no runtime dependencies. The Homebrew tap is the easiest method on developer machines. For CI, download the pre-built binary from GitHub releases. Polaris runs without cluster access in audit mode.',
        scanCommand: `polaris audit \
  --audit-path ./k8s/ \
  --format json \
  > polaris.json`,
        scanExplainer: 'The <code>polaris audit</code> subcommand validates Kubernetes manifests without connecting to a live cluster. <code>--audit-path</code> accepts a directory with YAML files or a single file. Output defaults to JSON. Use <code>--set-exit-code-on-danger</code> for CI gate enforcement.',
        scanLanguage: 'bash',
        overview: 'Polaris is an open-source policy engine for Kubernetes from Fairwinds. It validates resource configurations against best practice checks covering three domains: <strong>Security</strong> (privilege escalation, root containers, read-only filesystem), <strong>Reliability</strong> (resource requests/limits, liveness/readiness probes, stable image tags), and <strong>Efficiency</strong> (oversized resource requests).',
        whatItDoes: 'Polaris audits Kubernetes Deployment, DaemonSet, StatefulSet, Job, CronJob, and Pod manifests. It checks for dangerous security contexts (running as root, <code>allowPrivilegeEscalation: true</code>), missing security hardening (<code>readOnlyRootFilesystem</code>, non-root user), missing resource requests and limits, absence of liveness/readiness probes, and use of <code>latest</code> image tags.',
        prerequisites: [
            'Kubernetes YAML manifest files or Helm charts',
            'No cluster access required for CLI audit mode',
        ],
        sections: [
            {
                heading: 'Scanning Helm charts',
                body: 'Polaris can audit Helm charts directly without a pre-rendered manifest step.',
                code: `polaris audit \
  --helm-chart ./my-chart/ \
  --helm-values values.yaml \
  --format json > polaris-helm.json`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Fail on any danger-level issues', code: 'polaris audit --audit-path ./k8s/ --set-exit-code-on-danger' },
            { title: 'Fail if score drops below 80', code: 'polaris audit --audit-path ./k8s/ --set-exit-code-below-score 80' },
            { title: 'Docker (no install required)', code: 'docker run --rm -v $(pwd):/work quay.io/fairwinds/polaris:latest audit --audit-path /work/k8s/ --format json > polaris.json' },
        ],
        ciSnippet: `- name: Install Polaris
  run: |
    curl -L https://github.com/FairwindsOps/polaris/releases/latest/download/polaris_linux_amd64.tar.gz | tar xz
    sudo mv polaris /usr/local/bin/

- name: Audit Kubernetes manifests
  run: polaris audit --audit-path ./k8s/ --format json > polaris.json

- name: Upload to Vulnesis
  run: vulnesis upload --file polaris.json`,
        troubleshooting: [
            { title: 'Helm chart not scanned correctly', solution: 'Pre-render with helm template and then run polaris audit on the rendered YAML for full control.' },
            { title: 'All checks show as passing', solution: 'Polaris requires valid Kubernetes resource manifests with apiVersion, kind, and metadata.name. Non-Kubernetes YAML files are silently skipped.' },
        ],
    },

    {
        name: 'MITRE SAF',
        slug: 'mitre-saf',
        iconSlug: 'microsoft',
        type: 'cli',
        formats: ['SARIF', 'JSON', 'CSV'],
        tagline: 'MITRE Security Automation Framework CLI for converting security tool output to/from Heimdall Data Format',
        description: 'Integrate MITRE SAF CLI with Vulnesis. Use @mitre/saf to convert output from InSpec, DISA STIGs, Nessus, and SARIF into Heimdall Data Format, or convert HDF to SARIF for Vulnesis upload.',
        keywords: 'MITRE SAF, InSpec, Heimdall, HDF, SARIF, STIG, compliance, security automation, Vulnesis',
        docsUrl: 'https://saf-cli.mitre.org/',
        repoUrl: 'https://github.com/mitre/saf',
        installMethod: 'npx',
        installCommand: `npm install -g @mitre/saf
# or use without install:
npx @mitre/saf --help`,
        installNotes: 'The MITRE SAF CLI is an npm package that supersedes the deprecated <code>heimdall_tools</code> gem. Install globally with npm or invoke directly with npx. Node.js 18+ required. The CLI provides two major command groups: <code>convert</code> (normalise tool outputs into HDF or SARIF) and <code>view</code> (inspect HDF data).',
        scanCommand: `# SARIF to HDF (for Heimdall visualisation)
npx @mitre/saf convert sarif2hdf -i findings.sarif -o findings.hdf.json

# HDF to SARIF (for Vulnesis upload)
npx @mitre/saf convert hdf2sarif -i results.hdf.json -o results.sarif`,
        scanExplainer: 'The <code>convert sarif2hdf</code> subcommand converts a SARIF v2.1.0 JSON file into Heimdall Data Format (HDF). The reverse direction, <code>hdf2sarif</code>, converts HDF back to SARIF for tools that consume SARIF. Use <code>npx @mitre/saf convert --help</code> to see all supported conversions.',
        scanLanguage: 'bash',
        overview: 'The MITRE Security Automation Framework (SAF) CLI is a command-line toolkit for interoperability between security tool output formats. It converts results from 30+ security tools, including STIG Viewer, InSpec, Twistlock, Anchore, Nessus, Prowler, and SARIF-compliant tools, into Heimdall Data Format (HDF) for visualisation in MITRE Heimdall 2, and back to SARIF or ASFF for integration with other systems.',
        whatItDoes: 'The SAF CLI normalises heterogeneous security findings into a common format (HDF) and converts between formats on demand. Key use cases: convert InSpec DISA STIG scan results to SARIF for Vulnesis, convert SARIF findings to HDF for Heimdall visualisation, or convert Twistlock/Anchore container scan results for compliance dashboards.',
        prerequisites: [
            'Node.js 18+',
            'npm or npx',
            'Input files in a supported format (SARIF, InSpec JSON, DISA CKL, etc.)',
        ],
        sections: [
            {
                heading: 'Available conversion directions',
                body: 'The SAF CLI supports a rich set of bidirectional conversions.',
                code: `# InSpec JSON to HDF
npx @mitre/saf convert inspec2hdf -i inspec-output.json -o inspec.hdf.json

# HDF to SARIF (for Vulnesis upload)
npx @mitre/saf convert hdf2sarif -i results.hdf.json -o results.sarif

# AWS Security Hub ASFF to HDF
npx @mitre/saf convert asff2hdf -i asff-findings.json -o asff.hdf.json

# List all available conversions
npx @mitre/saf convert --help`,
                codeLanguage: 'bash',
            },
        ],
        ciSnippet: `- name: Install MITRE SAF CLI
  run: npm install -g @mitre/saf

- name: Convert InSpec results to SARIF
  run: |
    inspec exec ./my-profile --reporter json:inspec-output.json
    saf convert inspec2hdf -i inspec-output.json -o inspec.hdf.json
    saf convert hdf2sarif -i inspec.hdf.json -o inspec.sarif

- name: Upload report
  uses: actions/upload-artifact@v6
  with:
    name: mitre-saf
    path: inspec.sarif
    if-no-files-found: warn`,
        troubleshooting: [
            { title: 'saf: command not found after npm install -g', solution: 'Run npm config get prefix to find where global packages install, then add <prefix>/bin to your PATH. Or use npx @mitre/saf to run without global installation.' },
            { title: 'Conversion produces empty results array', solution: 'Check the input file format matches the converter\'s expected format. For SARIF input, ensure the file is valid SARIF v2.1.0 with a runs[].results array.' },
        ],
    },

    // ── License Compliance ─────────────────────────────────────────────


    {
        name: 'SW360',
        slug: 'sw360',
        iconSlug: 'spdx',
        type: 'saas',
        formats: ['SPDX', 'CycloneDX', 'JSON'],
        tagline: 'Eclipse Foundation SBOM management portal with REST API for SPDX and CycloneDX export',
        description: 'Integrate SW360 with Vulnesis. Use the SW360 REST API to export component and project SBOMs in SPDX or CycloneDX format, then upload to Vulnesis.',
        keywords: 'SW360, Eclipse, SBOM, SPDX, CycloneDX, licence management, REST API, Vulnesis',
        docsUrl: 'https://eclipse.dev/sw360/docs/development/restapi/dev-rest-api/',
        repoUrl: 'https://github.com/eclipse-sw360/sw360',
        overview: 'SW360 is an Eclipse Foundation project providing a web application and REST API backend for managing SBOMs, component inventories, licence obligations, and compliance workflows. It integrates with FOSSology for licence scanning and supports SPDX document attachments for components and releases. The REST API uses OAuth 2.0 bearer tokens.',
        whatItDoes: 'SW360 maintains a hierarchical model: Projects contain Releases of Components, each with licence determinations, SPDX documents, and clearing reports. The REST API lets you retrieve full project SBOMs as SPDX or CycloneDX JSON, query components by licence, and export clearing results.',
        prerequisites: [
            'SW360 deployment (Docker or on-premises)',
            'OAuth 2.0 bearer token',
            'SPDX enabled in sw360.properties: spdx.document.enabled=true',
        ],
        saasExportSteps: [
            'Deploy SW360 and obtain an OAuth 2.0 token.',
            'List projects: GET /api/projects: note the project ID.',
            'Export as CycloneDX: GET /api/projects/{id}/cyclonedxsbom',
            'Export as SPDX: GET /api/projects/{id}/spdxsbom',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `SW360_URL="https://sw360.example.com"
SW360_TOKEN="your-oauth-bearer-token"
PROJECT_ID="abc123"

# Export project SBOM in CycloneDX format
curl -s "\${SW360_URL}/api/projects/\${PROJECT_ID}/cyclonedxsbom" \
  -H "Authorization: Bearer \${SW360_TOKEN}" \
  -H "Accept: application/json" > sw360-sbom.cdx.json

vulnesis upload --file sw360-sbom.cdx.json`,
        troubleshooting: [
            { title: 'SPDX export returns empty or malformed document', solution: 'SPDX export requires spdx.document.enabled = true in /etc/sw360/sw360.properties. Restart the SW360 application after enabling.' },
            { title: 'CycloneDX SBOM missing transitive dependencies', solution: 'SW360 exports the direct component tree defined in the project\'s release relationships. Use the Import SBOM feature to auto-populate the component graph from an existing SBOM.' },
        ],
    },

    {
        name: 'ClearlyDefined',
        slug: 'clearlydefined',
        iconSlug: 'spdx',
        type: 'saas',
        formats: ['JSON', 'SPDX'],
        tagline: 'Crowdsourced open-source licence clarity service with a free public REST API',
        description: 'Integrate ClearlyDefined with Vulnesis. Query the ClearlyDefined REST API to retrieve curated licence and copyright definitions for open-source components, enriching your SBOMs before upload.',
        keywords: 'ClearlyDefined, open source, licence compliance, REST API, SPDX, component definitions, Vulnesis',
        docsUrl: 'https://docs.clearlydefined.io/',
        overview: 'ClearlyDefined is a community-driven initiative under the Open Source Initiative that curates accurate licence and copyright metadata for open-source packages. It harvests data automatically from package registries (npm, PyPI, Maven, NuGet, Cargo, etc.) using ScanCode and FOSSology. The API is free to use without authentication for read operations.',
        whatItDoes: 'ClearlyDefined returns a "definition" object per component including the source location, declared licence (SPDX expression), detected licence evidence, copyright holders, and a score (0-100) indicating completeness. A score of 70+ indicates a well-curated definition. Use it to enrich SBOMs before uploading to Vulnesis.',
        prerequisites: [
            'No authentication required for read-only access',
            'Component coordinates: {type}/{provider}/{namespace}/{name}/{revision}',
        ],
        saasExportSteps: [
            'No authentication required.',
            'Construct the component coordinate: {type}/{provider}/{namespace}/{name}/{revision}, e.g., npm/npmjs/-/lodash/4.17.21.',
            'Fetch a definition: GET https://api.clearlydefined.io/definitions/{coordinate}.',
            'Bulk fetch: POST https://api.clearlydefined.io/definitions with JSON array of coordinates.',
            'Integrate definitions into your SBOM pipeline and upload to Vulnesis.',
        ],
        saasExportCommand: `# Fetch a single component definition (no auth required)
curl -s "https://api.clearlydefined.io/definitions/npm/npmjs/-/lodash/4.17.21" \
  -H 'Accept: application/json' | jq '{
    name: .coordinates.name,
    version: .coordinates.revision,
    license: .licensed.declared,
    score: .scores.effective
  }'

# Bulk fetch multiple components
curl -s -X POST "https://api.clearlydefined.io/definitions" \
  -H 'Content-Type: application/json' \
  -d '["npm/npmjs/-/lodash/4.17.21","pypi/pypi/-/requests/2.31.0"]' \
  | jq '.' > clearlydefined-definitions.json`,
        troubleshooting: [
            { title: 'Definition returns score of 0 or no licence data', solution: 'ClearlyDefined may not have harvested the component yet. Submit it for harvesting via the ClearlyDefined UI at clearlydefined.io. Expect results within a few hours for popular packages.' },
            { title: 'Unexpected LicenseRef in SPDX expression', solution: 'LicenseRef entries indicate custom or unrecognised licences. Map known LicenseRef values to SPDX expressions using the SPDX licence list or a custom mapping table in your pipeline.' },
        ],
    },

    {
        name: 'LicenseFinder',
        slug: 'licensefinder',
        iconSlug: 'ruby',
        type: 'cli',
        formats: ['JSON', 'CSV', 'HTML', 'Text'],
        tagline: 'Multi-language licence compliance gem that identifies dependency licences and generates exception reports',
        description: 'Integrate LicenseFinder with Vulnesis. Run LicenseFinder against your project to detect dependency licences, export as JSON or CSV, and upload to Vulnesis for licence risk tracking.',
        keywords: 'LicenseFinder, licence compliance, Ruby, gem, npm, Maven, Gradle, JSON, Vulnesis',
        docsUrl: 'https://github.com/pivotal/LicenseFinder',
        repoUrl: 'https://github.com/pivotal/LicenseFinder',
        installMethod: 'gem',
        installCommand: `gem install license_finder

# Or add to Gemfile (recommended for projects)
bundle add license_finder --dev`,
        installNotes: 'LicenseFinder is a Ruby gem that wraps your project\'s native package managers: Bundler, npm, Yarn, pip, Maven, Gradle, Cargo, Go modules, CocoaPods, and more. Install it globally with <code>gem install license_finder</code>. Ruby 3.0+ is required.',
        scanCommand: `license_finder report --format json > license-report.json`,
        scanExplainer: 'The <code>license_finder report</code> command enumerates all direct and transitive dependencies, detects licences for each, compares them against an allowed/denied list, and outputs a structured report. The <code>--format json</code> flag produces machine-readable JSON listing each package, version, detected licences, and approval status.',
        scanLanguage: 'bash',
        overview: 'LicenseFinder, maintained by Pivotal Labs, automates licence compliance for projects using multiple package managers simultaneously. It discovers all dependencies (including transitive ones) and determines their licences by reading metadata files, README content, and licence text files. Results are compared against a policy (approved licences list).',
        whatItDoes: 'LicenseFinder produces an actionable compliance report: a list of all dependencies, their detected licences, and whether they are approved, denied, or pending. Teams record decisions (approve, deny, whitelist) as YAML entries in <code>doc/dependency_decisions.yml</code> that persist across runs.',
        prerequisites: [
            'Ruby 3.0+',
            'Relevant package managers installed (npm, pip, mvn, etc.)',
            'Dependencies must be installed first (npm install, bundle install, etc.)',
        ],
        sections: [
            {
                heading: 'Recording licence decisions',
                body: 'The LicenseFinder workflow is iterative: scan, review action items, record decisions, rescan.',
                code: `# Approve a specific licence type for all packages
license_finder permitted_licenses add MIT
license_finder permitted_licenses add "Apache 2.0"

# Approve a specific package by name
license_finder approvals add lodash --who "Security Team" --why "Reviewed and approved"

# Deny a specific package
license_finder restricted_licenses add GPL-3.0`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Report only action items (unapproved)', code: `license_finder action_items --format json > action-items.json` },
            { title: 'HTML report', code: `license_finder report --format html > license-report.html` },
            { title: 'Exclude dev dependencies (npm)', code: `license_finder report --format json --npm-exclude-groups devDependencies > license-report.json` },
        ],
        ciSnippet: `- name: Install LicenseFinder
  run: gem install license_finder

- name: Install project dependencies
  run: npm install   # or bundle install / pip install -r requirements.txt

- name: Run LicenseFinder
  run: license_finder report --format json > license-report.json

- name: Upload to Vulnesis
  run: vulnesis upload --file license-report.json`,
        troubleshooting: [
            { title: 'No dependencies detected', solution: 'Ensure dependencies are installed first (npm install, bundle install, etc.). Run license_finder report --debug to see which package managers are activated.' },
            { title: 'Wrong licence detected for a package', solution: 'Record a manual decision: license_finder licenses add <package> <licence> to override detection. This is stored in dependency_decisions.yml.' },
        ],
    },

    // ── Fuzzing ────────────────────────────────────────────────────────


    {
        name: 'AFL++',
        slug: 'aflplusplus',
        iconSlug: 'aflplusplus',
        type: 'cli',
        language: 'C / C++ / binary targets',
        formats: ['JSON'],
        tagline: 'Coverage-guided fuzzer for C/C++: find crashes and convert them to findings',
        description: 'Integrate AFL++ with Vulnesis. Fuzz C/C++ binaries to discover crashes, then convert crash artifacts to JSON findings for upload.',
        keywords: 'AFL++, fuzzer, coverage-guided fuzzing, crash, C, C++, security testing, Vulnesis',
        docsUrl: 'https://aflplus.plus/',
        repoUrl: 'https://github.com/AFLplusplus/AFLplusplus',
        installMethod: 'docker',
        installCommand: `# Docker (recommended: all tooling pre-installed)
docker pull aflplusplus/aflplusplus
docker run -ti -v $(pwd):/src aflplusplus/aflplusplus`,
        installNotes: 'The AFL++ Docker image is the easiest way to get started. It includes all compilers, QEMU for binary-only fuzzing, and all AFL++ components pre-built.',
        scanCommand: `# Step 1: Compile target with AFL++ instrumentation
afl-clang-fast -o target_fuzz fuzz_target.c

# Step 2: Create seed corpus
mkdir seeds && echo "hello" > seeds/seed1.txt

# Step 3: Run fuzzer
AFL_FAST_CAL=1 afl-fuzz -i seeds -o out -- ./target_fuzz @@

# Crashes saved to: out/default/crashes/`,
        scanExplainer: 'AFL++ instruments the target binary at compile time with <code>afl-clang-fast</code> (LLVM-based). The fuzzer monitors code coverage feedback to mutate inputs and maximize path exploration. Crashes are saved to <code>out/default/crashes/</code> with filenames encoding the signal type (SIGSEGV=11, SIGABRT=6).',
        scanLanguage: 'bash',
        overview: 'AFL++ is the community-maintained successor to American Fuzzy Lop (AFL), one of the most effective coverage-guided fuzzers. AFL++ finds crashes (memory corruption, integer overflows, null dereferences) that static analysis misses because they require specific input sequences.',
        whatItDoes: 'AFL++ instruments a target binary and generates a corpus of test inputs designed to maximize code coverage. When an input causes a crash, AFL++ saves it to the <code>crashes/</code> directory. Crash artifacts need to be reproduced and documented as Vulnetix-compatible JSON findings.',
        prerequisites: [
            'Linux (AFL++ works best on Linux)',
            'Docker for the recommended containerised approach',
            'clang/LLVM 13+ for afl-clang-fast instrumentation',
        ],
        outputExplainer: 'AFL++ produces crash input files, not SARIF. Each crash file name encodes metadata: <code>id:000000,sig:11,src:000001,...</code>. The <code>sig</code> field is the Unix signal. To create Vulnetix-compatible findings, reproduce each crash with ASan, capture the stack trace, and serialize as JSON.',
        sections: [
            {
                heading: 'Converting crashes to Vulnesis findings',
                body: 'After fuzzing, convert crash inputs to Vulnetix-compatible JSON findings.',
                code: `# Reproduce crashes with ASan for stack traces
AFL_USE_ASAN=1 afl-clang-fast -o target_asan -fsanitize=address fuzz_target.c

# Convert crashes to JSON findings
python3 << 'EOF'
import os, json, subprocess, datetime
findings = []
for f in os.listdir("out/default/crashes"):
    if f.startswith("id:"):
        result = subprocess.run(["./target_asan", f"out/default/crashes/{f}"],
            capture_output=True, timeout=5)
        findings.append({
            "tool": "AFL++", "type": "crash", "severity": "high",
            "crash_file": f, "signal": result.returncode,
            "stderr": result.stderr.decode('utf-8', errors='replace')[:500]
        })
print(json.dumps(findings, indent=2))
EOF > aflpp-crashes.json
vulnesis upload --file aflpp-crashes.json`,
                codeLanguage: 'bash',
            },
        ],
        advancedCommands: [
            { title: 'Multi-core fuzzing (parallel instances)', code: `AFL_FAST_CAL=1 afl-fuzz -M main-fuzzer -i seeds -o out -- ./target_fuzz @@ &
AFL_FAST_CAL=1 afl-fuzz -S secondary1 -i seeds -o out -- ./target_fuzz @@` },
            { title: 'QEMU mode for binary-only targets', code: `afl-fuzz -Q -i seeds -o out -- ./binary_no_source @@` },
        ],
        ciSnippet: `- name: Build fuzz target
  run: |
    docker run --rm -v $(pwd):/src aflplusplus/aflplusplus \
      bash -c "cd /src && AFL_USE_ASAN=1 afl-clang-fast -o target_fuzz fuzz_target.c"

- name: Run fuzzer (60 seconds)
  run: |
    docker run --rm -v $(pwd):/src aflplusplus/aflplusplus \
      bash -c "timeout 60 afl-fuzz -i /src/seeds -o /src/out -- /src/target_fuzz @@ || true"

- name: Check for crashes
  run: ls out/default/crashes/ | grep "^id:" | wc -l`,
        troubleshooting: [
            { title: 'afl-fuzz: no instrumentation detected', solution: 'Compile with afl-clang-fast or afl-gcc, not plain gcc/clang. Run afl-showmap -o /dev/null -- ./target to verify instrumentation.' },
            { title: 'Core dumps interfere with crash detection', solution: 'Set: echo core > /proc/sys/kernel/core_pattern (requires root).' },
        ],
    },

    {
        name: 'libFuzzer',
        slug: 'libfuzzer',
        iconSlug: 'libfuzzer',
        type: 'cli',
        language: 'C / C++',
        formats: ['JSON'],
        tagline: 'LLVM in-process coverage-guided fuzzer built into Clang',
        description: 'Integrate libFuzzer with Vulnesis. Write fuzz targets compiled with -fsanitize=fuzzer, run them to discover crashes, and convert findings to JSON.',
        keywords: 'libFuzzer, LLVM, Clang, fuzzer, C, C++, coverage-guided, crash, Vulnesis',
        docsUrl: 'https://llvm.org/docs/LibFuzzer.html',
        installMethod: 'binary',
        installCommand: `# Ubuntu/Debian
sudo apt-get install clang llvm

# macOS via Homebrew
brew install llvm

# Verify: libFuzzer is part of clang
clang -fsanitize=fuzzer empty.c -o test && echo "libFuzzer available"`,
        installNotes: 'libFuzzer is bundled with Clang/LLVM: there is no separate installation. Any system with Clang 6+ has libFuzzer. The <code>-fsanitize=fuzzer</code> flag links libFuzzer and replaces <code>main()</code> with the fuzzer driver.',
        scanCommand: `# Compile the fuzz target
clang++ -g -fsanitize=fuzzer,address fuzz_target.cc -o fuzz_target

# Run the fuzzer
./fuzz_target -max_total_time=300 corpus/`,
        scanExplainer: '<code>-fsanitize=fuzzer</code> links libFuzzer and instruments for coverage. <code>-fsanitize=address</code> adds AddressSanitizer. <code>-max_total_time=300</code> runs for 300 seconds. Crashes are saved as files named <code>crash-&lt;sha1hash&gt;</code>.',
        scanLanguage: 'bash',
        overview: 'libFuzzer is LLVM\'s in-process, coverage-guided fuzzing library used by Google\'s OSS-Fuzz infrastructure. Unlike AFL++ which forks the target for each input, libFuzzer calls the fuzz target function directly in a loop, making it much faster for targets with expensive initialization.',
        whatItDoes: 'libFuzzer repeatedly calls your <code>LLVMFuzzerTestOneInput()</code> function with generated inputs, observing code coverage to guide mutation. When the target crashes, libFuzzer saves the crash input and prints the stack trace. Crash files need to be documented as Vulnesis findings.',
        prerequisites: [
            'Clang 6+ (libFuzzer is bundled)',
            'Target source code with a LLVMFuzzerTestOneInput() harness',
        ],
        sections: [
            {
                heading: 'Writing a libFuzzer fuzz target',
                body: 'An libFuzzer harness wraps the target function and reads fuzzer-provided input.',
                code: `// fuzz_target.cc, libFuzzer harness
#include <stdint.h>
#include <stddef.h>
#include "my_parser.h"

extern "C" int LLVMFuzzerTestOneInput(const uint8_t *data, size_t size) {
    if (size == 0) return 0;
    MyParser parser;
    parser.parse(data, size);  // function to fuzz
    return 0;
}`,
                codeLanguage: 'cpp',
                codeFilename: 'fuzz_target.cc',
            },
        ],
        advancedCommands: [
            { title: 'Minimize crash input', code: `./fuzz_target -minimize_crash=1 -max_total_time=60 -exact_artifact_path=crash_min crash-abc123` },
        ],
        ciSnippet: `- name: Install Clang
  run: sudo apt-get install -y clang

- name: Build fuzz target
  run: clang++ -g -fsanitize=fuzzer,address fuzz_target.cc -o fuzz_target

- name: Run libFuzzer (2 minutes)
  run: |
    timeout 120 ./fuzz_target -max_total_time=120 corpus/ || true
    ls crash-* 2>/dev/null && echo "Crashes found!" || echo "No crashes"`,
        troubleshooting: [
            { title: '-fsanitize=fuzzer not found', solution: 'Ensure you are using clang, not gcc. Run: which clang && clang --version. Install clang: sudo apt-get install clang.' },
        ],
    },

    {
        name: 'OSS-Fuzz',
        slug: 'oss-fuzz',
        iconSlug: 'google',
        type: 'saas',
        formats: ['JSON'],
        tagline: 'Google\'s free continuous fuzzing service for open-source projects, powered by ClusterFuzz',
        description: 'Integrate OSS-Fuzz with Vulnesis. Onboard your open-source project to receive continuous fuzzing from Google, then monitor and export discovered vulnerabilities for Vulnesis ingestion.',
        keywords: 'OSS-Fuzz, Google, fuzzing, continuous fuzzing, open source, vulnerabilities, Vulnesis',
        docsUrl: 'https://google.github.io/oss-fuzz/',
        repoUrl: 'https://github.com/google/oss-fuzz',
        overview: 'OSS-Fuzz is a free, continuous fuzzing service for open-source software operated by Google. It uses libFuzzer, AFL++, Honggfuzz, and Centipede with AddressSanitizer, MemorySanitizer, and UndefinedBehaviorSanitizer to detect memory corruption, use-after-free, buffer overflows, and other security-critical bugs at scale. Over 1,000 open-source projects are integrated.',
        whatItDoes: 'Once integrated, OSS-Fuzz builds your fuzz targets in Google\'s ClusterFuzz infrastructure and runs them continuously. When a crash is found, the team is notified via the OSS-Fuzz issue tracker with a minimised reproducer test case, sanitiser output, and stack trace. Vulnerability details are accessible via the OSV (Open Source Vulnerabilities) database after the 90-day disclosure window.',
        saasExportSteps: [
            'Onboard your project: submit a PR to https://github.com/google/oss-fuzz adding project.yaml, build.sh, and fuzz target source files.',
            'Once merged, OSS-Fuzz begins building and running your fuzz targets within 24 hours.',
            'Monitor findings at https://bugs.chromium.org/p/oss-fuzz/issues/list.',
            'After public disclosure, vulnerabilities appear in OSV at https://osv.dev.',
            'Export OSV entries: curl https://api.osv.dev/v1/query -d \'{"package":{"name":"yourproject","ecosystem":"GitHub"}}\'',
        ],
        saasExportCommand: `# Query OSV for vulnerabilities (after disclosure)
curl -s -X POST "https://api.osv.dev/v1/query" \
  -H "Content-Type: application/json" \
  -d '{"package":{"name":"your-project","ecosystem":"GitHub"}}' \
  | jq '.vulns' > ossfuzz-vulns.json

# Get details for a specific vulnerability
curl -s "https://api.osv.dev/v1/vulns/OSV-2024-12345" | jq '.' > ossfuzz-single.json

vulnesis upload --file ossfuzz-vulns.json`,
        troubleshooting: [
            { title: 'No bugs found after weeks of fuzzing', solution: 'Ensure fuzz targets reach deep code paths, accept arbitrary input, and maximise coverage. Check coverage reports at https://oss-fuzz.com/coverage. Add seed corpus files to guide initial exploration.' },
            { title: 'Build failing in OSS-Fuzz infrastructure', solution: 'Reproduce locally: git clone https://github.com/google/oss-fuzz && python infra/helper.py build_fuzzers <project>. Common issues: missing dependencies in Dockerfile, hard-coded paths.' },
        ],
    },

    {
        name: 'Honggfuzz',
        slug: 'honggfuzz',
        iconSlug: 'honggfuzz',
        type: 'cli',
        language: 'C / C++',
        formats: ['JSON'],
        tagline: 'Google\'s security-oriented feedback-driven fuzzer with hardware coverage',
        description: 'Integrate Honggfuzz with Vulnesis. Fuzz C/C++ targets using software or hardware coverage, then convert crash findings to JSON for upload.',
        keywords: 'Honggfuzz, Google, fuzzer, coverage-guided, C, C++, crash, security, Vulnesis',
        docsUrl: 'https://honggfuzz.dev/',
        repoUrl: 'https://github.com/google/honggfuzz',
        installMethod: 'binary',
        installCommand: `# Build from source (Ubuntu)
sudo apt-get install -y build-essential binutils-dev libunwind-dev libblocksruntime-dev
git clone https://github.com/google/honggfuzz
cd honggfuzz && make && sudo cp honggfuzz /usr/local/bin/`,
        installNotes: 'Honggfuzz is built from source. The <code>hfuzz_cc/</code> directory contains compiler wrappers for compiling instrumented targets. On Linux, Honggfuzz can use Intel BTS or Intel PT for hardware-based coverage, significantly faster than software instrumentation.',
        scanCommand: `# Step 1: Compile target with Honggfuzz instrumentation
./hfuzz_cc/hfuzz-clang -o target_hfuzz fuzz_target.c my_library.c

# Step 2: Run Honggfuzz
honggfuzz -i corpus/ -o findings/ -- ./target_hfuzz ___FILE___`,
        scanExplainer: 'The <code>___FILE___</code> placeholder tells Honggfuzz to replace it with the path to the generated test input when invoking the target. Crash files are written to the working directory with descriptive filenames encoding the signal and program counter.',
        scanLanguage: 'bash',
        overview: 'Honggfuzz is Google\'s security-oriented fuzzer, used internally to fuzz Chrome, Android, and other critical projects. It supports software-based coverage (Clang SanitizerCoverage) and hardware-based coverage (Intel BTS, Intel PT). Honggfuzz is multi-threaded by default, running N fuzzing instances in parallel.',
        whatItDoes: 'Honggfuzz instruments targets with the <code>hfuzz_cc</code> compiler wrappers and guides mutation based on coverage feedback. Crash files are named with signal information: e.g., <code>SIGABRT.PC.4005f0.STACK.1f2e3d.CODE.6.ADDR.0.INSTR.callq.fuzz</code>. Convert crash metadata to JSON for Vulnesis.',
        prerequisites: [
            'Linux (best support) or macOS',
            'clang or gcc for software instrumentation',
            'libunwind-dev for stack unwinding',
        ],
        advancedCommands: [
            { title: 'Multi-threaded fuzzing', code: `honggfuzz -n 8 -i corpus/ -- ./target_hfuzz ___FILE___` },
            { title: 'Persistent mode (faster)', code: `honggfuzz -P -i corpus/ -- ./target_hfuzz` },
        ],
        ciSnippet: `- name: Build Honggfuzz and target
  run: |
    git clone --depth=1 https://github.com/google/honggfuzz
    cd honggfuzz && make
    ./hfuzz_cc/hfuzz-clang -o target_hfuzz ../fuzz_target.c

- name: Run Honggfuzz (60 seconds)
  run: |
    cd honggfuzz
    timeout 60 ./honggfuzz -i ../corpus/ -o ../findings/ -- ./target_hfuzz ___FILE___ || true`,
        troubleshooting: [
            { title: 'make: missing libunwind', solution: 'Install development headers: sudo apt-get install libunwind-dev libblocksruntime-dev.' },
        ],
    },

    {
        name: 'Jazzer',
        slug: 'jazzer',
        iconSlug: 'java',
        type: 'cli',
        language: 'Java / JVM',
        formats: ['JSON'],
        tagline: 'Coverage-guided JVM fuzzer from Code Intelligence, based on libFuzzer',
        description: 'Integrate Jazzer with Vulnesis. Fuzz Java libraries with coverage-guided mutations, then convert JVM crash findings to JSON for upload.',
        keywords: 'Jazzer, Java, JVM, fuzzer, coverage-guided, crash, Code Intelligence, Vulnesis',
        docsUrl: 'https://github.com/CodeIntelligenceTesting/jazzer/blob/main/docs/common.md',
        repoUrl: 'https://github.com/CodeIntelligenceTesting/jazzer',
        installMethod: 'binary',
        installCommand: `# Download the latest Jazzer release from GitHub
curl -L https://github.com/CodeIntelligenceTesting/jazzer/releases/latest/download/jazzer_release.tar.gz \
  -o jazzer.tar.gz && tar xzf jazzer.tar.gz

# Or via Maven/Gradle (for JUnit 5 integration)
# Maven: add com.code-intelligence:jazzer-junit:0.22.0 to test dependencies`,
        installNotes: 'Jazzer is distributed as a standalone binary with its own JVM launcher, or as a JUnit 5 test dependency. The JUnit 5 approach is recommended for CI, tests look like ordinary JUnit tests but fuzz when run with Jazzer.',
        scanCommand: `# Run Jazzer with a fuzz target class
./jazzer --cp=target/classes:target/dependency/* \
  --target_class=com.example.FuzzTarget \
  --instrumentation_includes=com.example.** \
  corpus/`,
        scanExplainer: '<code>--cp</code> specifies the classpath. <code>--target_class</code> is the fully-qualified class name containing the fuzz target. <code>--instrumentation_includes</code> limits coverage instrumentation to your code. Jazzer generates inputs and calls <code>fuzzerTestOneInput()</code> repeatedly.',
        scanLanguage: 'bash',
        overview: 'Jazzer is a coverage-guided fuzzer for JVM targets using libFuzzer\'s mutation engine with JVM-based coverage instrumentation. Jazzer integrates with JUnit 5 via the <code>@FuzzTest</code> annotation, making fuzz targets look like ordinary unit tests.',
        whatItDoes: 'Jazzer calls the fuzz target\'s <code>fuzzerTestOneInput(byte[] input)</code> method repeatedly with mutated byte arrays. When the target throws an uncaught exception, timeout, or triggers sanitizer checks, Jazzer saves the crash input and reports the exception type and stack trace.',
        prerequisites: [
            'Java 8+ (Java 11+ recommended)',
            'Jazzer binary or jazzer-junit Maven/Gradle dependency',
        ],
        sections: [
            {
                heading: 'Writing a Jazzer fuzz target',
                body: 'The simplest Jazzer target takes a <code>byte[]</code> input. For more complex inputs, use <code>FuzzedDataProvider</code>.',
                code: `// FuzzTarget.java: JUnit 5 integration
import com.code_intelligence.jazzer.junit.FuzzTest;
import com.code_intelligence.jazzer.api.FuzzedDataProvider;
import com.example.MyParser;

public class FuzzTargetTest {
    @FuzzTest
    public void fuzzMyParser(FuzzedDataProvider data) {
        String input = data.consumeString(1000);
        int flags = data.consumeInt();
        try {
            MyParser.parse(input, flags);
        } catch (IllegalArgumentException e) {
            // Expected for invalid input, not a crash
        }
    }
}`,
                codeLanguage: 'java',
                codeFilename: 'FuzzTargetTest.java',
            },
        ],
        ciSnippet: `- name: Set up Java
  uses: actions/setup-java@v4
  with:
    java-version: '17'
    distribution: 'temurin'

- name: Build project
  run: mvn package -DskipTests

- name: Download Jazzer
  run: |
    curl -L https://github.com/CodeIntelligenceTesting/jazzer/releases/latest/download/jazzer_release.tar.gz | tar xz

- name: Run Jazzer (5 minutes)
  run: |
    timeout 300 ./jazzer --cp=target/classes:target/dependency/* \
      --target_class=com.example.FuzzTarget corpus/ || true`,
        troubleshooting: [
            { title: 'ClassNotFoundException for target class', solution: 'Ensure all dependencies are on the classpath. Verify the class name is fully qualified (com.example.ClassName).' },
        ],
    },

    {
        name: 'ClusterFuzz',
        slug: 'clusterfuzz',
        iconSlug: 'google',
        type: 'saas',
        formats: ['JSON'],
        tagline: 'Google\'s scalable distributed fuzzing infrastructure that powers OSS-Fuzz',
        description: 'Integrate ClusterFuzz with Vulnesis. Deploy ClusterFuzz for internal fuzzing at scale, monitor crash findings via the web UI and API, and export discovered vulnerabilities to Vulnesis.',
        keywords: 'ClusterFuzz, Google, fuzzing, distributed fuzzing, crash analysis, vulnerabilities, Vulnesis',
        docsUrl: 'https://google.github.io/clusterfuzz/',
        repoUrl: 'https://github.com/google/clusterfuzz',
        installMethod: 'binary',
        installCommand: `# Deploy ClusterFuzz on GCP
git clone https://github.com/google/clusterfuzz
cd clusterfuzz
python butler.py create_config
python butler.py deploy`,
        installNotes: 'ClusterFuzz runs on Google Cloud Platform (GCP) using Compute Engine, Cloud Storage, and Pub/Sub. Organisations can deploy their own ClusterFuzz instance for private continuous fuzzing. The same infrastructure powers OSS-Fuzz and Chrome\'s security fuzzing programme.',
        scanCommand: `# ClusterFuzz REST API (requires API key from ClusterFuzz admin)
CF_URL="https://your-clusterfuzz.appspot.com"
CF_TOKEN="your-access-token"

# List open testcases
curl -s "\${CF_URL}/testcases/load" \
  -H "Authorization: Bearer \${CF_TOKEN}" \
  | jq '.testcases' > clusterfuzz-crashes.json

vulnesis upload --file clusterfuzz-crashes.json`,
        scanExplainer: 'ClusterFuzz continuously runs fuzz targets across a fleet of bots, collects crashes, symbolises stack traces, minimises reproducers, and de-duplicates based on stacktrace signatures. The web dashboard shows crash statistics and per-fuzzer performance metrics.',
        scanLanguage: 'bash',
        overview: 'ClusterFuzz is Google\'s open-source distributed fuzzing infrastructure that powers OSS-Fuzz. It manages bot fleets, automatically minimises crash reproducers, de-duplicates crashes, tracks regression ranges using bisection, and verifies fixes. Deploy your own instance for private continuous fuzzing.',
        whatItDoes: 'ClusterFuzz continuously runs fuzz targets across a fleet of bots, collects crashes, symbolises stack traces using debug information, minimises reproducers, and de-duplicates based on stacktrace signatures. The REST API provides programmatic access to testcases, crash statistics, and bug reports.',
        prerequisites: [
            'Google Cloud Platform account (for production deployment)',
            'Python 3.8+ (for butler.py deployment script)',
        ],
        troubleshooting: [
            { title: 'Bots not picking up jobs', solution: 'Verify bots are started with correct PROJECT_NAME and credentials. Check Cloud Pub/Sub subscriptions. Run python butler.py run_bot locally to test bot configuration.' },
        ],
    },

    {
        name: 'Atheris',
        slug: 'atheris',
        iconSlug: 'python',
        type: 'cli',
        language: 'Python',
        formats: ['JSON'],
        tagline: 'Google\'s coverage-guided Python fuzzer based on libFuzzer',
        description: 'Integrate Atheris with Vulnesis. Fuzz Python libraries with coverage-guided mutations, then convert crash findings to JSON for upload.',
        keywords: 'Atheris, Python, fuzzer, coverage-guided, Google, crash, libFuzzer, Vulnesis',
        docsUrl: 'https://github.com/google/atheris',
        repoUrl: 'https://github.com/google/atheris',
        installMethod: 'uv',
        installCommand: `# Recommended: ephemeral environment
uv run --with atheris python3 -c "import atheris; print('Atheris ready')"

# Or install globally
pip install atheris`,
        installNotes: 'Atheris is a Python package that links against libFuzzer from Clang. Requires Python 3.11+ (versions 3.10 and below are unsupported in current releases).',
        scanCommand: `# Run the fuzz target script
python3 fuzz_target.py -max_total_time=300

# Or via uv
uv run --with atheris python3 fuzz_target.py -max_total_time=300`,
        scanExplainer: 'Atheris fuzz targets are plain Python scripts that call <code>atheris.Setup()</code> and <code>atheris.Fuzz()</code>. All libFuzzer command-line flags (<code>-max_total_time</code>, <code>-jobs</code>, <code>-dict</code>) are passed after the script name. Crashes are saved as files named <code>crash-&lt;sha1&gt;</code>.',
        scanLanguage: 'bash',
        overview: 'Atheris is Google\'s coverage-guided Python fuzzer, built on top of libFuzzer. It provides Python-level coverage feedback to the libFuzzer mutation engine, the fuzzer learns from which Python lines and branches are executed. Atheris instruments Python bytecode using a custom coverage hook.',
        whatItDoes: 'Atheris wraps the Python interpreter with coverage instrumentation. Your fuzz target defines a <code>TestOneInput(data)</code> function that receives a bytes object and calls Python code. Atheris generates mutations, calls the function, and monitors for crashes (exceptions, timeouts, OOM).',
        prerequisites: [
            'Python 3.11+',
            'atheris package: pip install atheris',
        ],
        sections: [
            {
                heading: 'Writing an Atheris fuzz target',
                body: 'An Atheris fuzz target is a Python script. Import the module to fuzz inside an <code>atheris.instrument_imports()</code> context to enable coverage tracking.',
                code: `# fuzz_target.py: Atheris fuzz target
import sys, atheris

with atheris.instrument_imports():
    import my_parser  # the library you want to fuzz

def TestOneInput(data):
    fdp = atheris.FuzzedDataProvider(data)
    input_string = fdp.ConsumeUnicode(1000)
    flags = fdp.ConsumeInt(4)
    try:
        my_parser.parse(input_string, flags)
    except ValueError:
        pass  # expected for invalid input

atheris.Setup(sys.argv, TestOneInput)
atheris.Fuzz()`,
                codeLanguage: 'python',
                codeFilename: 'fuzz_target.py',
            },
        ],
        ciSnippet: `- name: Install Atheris
  run: pip install atheris

- name: Run Atheris fuzz target (5 minutes)
  run: |
    timeout 300 python3 fuzz_target.py -max_total_time=300 corpus/ || true
    ls crash-* 2>/dev/null && echo "Crashes found!" || echo "No crashes in this run"`,
        troubleshooting: [
            { title: 'ImportError: cannot import name atheris', solution: 'Install with pip: pip install atheris. Check Python version: python3 --version (need 3.11+).' },
        ],
    },

    {
        name: 'Boofuzz',
        slug: 'boofuzz',
        iconSlug: 'python',
        type: 'cli',
        language: 'Python / Network Protocols',
        formats: ['JSON'],
        tagline: 'Network protocol fuzzer: fuzz any TCP/UDP/serial protocol with Python',
        description: 'Integrate Boofuzz with Vulnesis. Fuzz network protocols to discover crashes and unexpected responses, then convert findings to JSON for upload.',
        keywords: 'Boofuzz, network fuzzer, protocol fuzzer, Python, TCP, UDP, crash, Vulnesis',
        docsUrl: 'https://boofuzz.readthedocs.io/',
        repoUrl: 'https://github.com/jtpereyda/boofuzz',
        installMethod: 'uv',
        installCommand: `# Recommended: ephemeral environment
uv run --with boofuzz python3 -c "import boofuzz; print(boofuzz.__version__)"

# Or install globally
pip install boofuzz`,
        installNotes: 'Boofuzz is a pure-Python library. The web monitoring interface runs on port 26000 by default. Boofuzz writes a SQLite database (<code>boofuzz-results.db</code>) with all sent messages and crash information.',
        scanCommand: `# Run the fuzz script
uv run --with boofuzz python3 fuzz_protocol.py`,
        scanExplainer: 'Boofuzz fuzzer logic is written as a Python script defining the protocol structure and session parameters. The script connects to the target, defines message fields as boofuzz primitives, and iterates through mutations. Results are stored in a SQLite database.',
        scanLanguage: 'bash',
        overview: 'Boofuzz is the successor to the Sulley network protocol fuzzing framework. It takes a structured approach: describe protocol messages using boofuzz primitives (<code>s_string</code>, <code>s_int</code>, <code>s_bytes</code>), and boofuzz systematically mutates each field while sending valid data in others. This is <strong>generation-based fuzzing</strong>, effective for proprietary protocols.',
        whatItDoes: 'Boofuzz establishes connections to network targets (TCP, UDP, SSL, serial) and sends protocol messages with fuzzed fields. When a crash is detected (connection reset, timeout, custom monitor), boofuzz records the last sent message in the SQLite database. Export crash records to JSON for Vulnesis upload.',
        prerequisites: [
            'Python 3.8+',
            'Network access to the target host/port',
            'Knowledge of the protocol structure being fuzzed',
        ],
        sections: [
            {
                heading: 'Writing a Boofuzz protocol fuzzer',
                body: 'A Boofuzz script defines the target connection, protocol message structure using primitives, and the session.',
                code: `# fuzz_protocol.py: Boofuzz protocol fuzzer
from boofuzz import *

def main():
    session = Session(
        target=Target(connection=TCPSocketConnection("192.168.1.100", 8080)),
        sleep_time=0.5,
    )

    s_initialize("HTTP_GET")
    s_string("GET", fuzzable=False)
    s_delim(" ", fuzzable=False)
    s_string("/path")                   # fuzzed path
    s_static("\r\n\r\n")

    session.connect(s_get("HTTP_GET"))
    session.fuzz()

if __name__ == "__main__":
    main()`,
                codeLanguage: 'python',
                codeFilename: 'fuzz_protocol.py',
            },
            {
                heading: 'Exporting crash findings to Vulnesis JSON',
                body: 'After fuzzing, query the boofuzz SQLite database to extract crash records.',
                code: `# export_crashes.py
import sqlite3, json, glob, datetime

db_files = sorted(glob.glob("boofuzz-results/*.db"))
if not db_files: exit("No DB found")

conn = sqlite3.connect(db_files[-1])
cursor = conn.cursor()
cursor.execute("SELECT tc.id, tc.name, tc.request, cr.description FROM test_cases tc JOIN crashes cr ON tc.id = cr.test_case_id")

findings = [{"tool": "Boofuzz", "type": "network_protocol_crash",
             "severity": "high", "title": f"Crash: {name}", "crashing_message": req[:500]}
            for (tc_id, name, req, desc) in cursor.fetchall()]

with open("boofuzz-crashes.json", "w") as f:
    json.dump(findings, f, indent=2)`,
                codeLanguage: 'python',
                codeFilename: 'export_crashes.py',
            },
        ],
        ciSnippet: `- name: Install Boofuzz
  run: pip install boofuzz

- name: Start target service
  run: ./target_server &

- name: Run Boofuzz (10 minutes)
  run: timeout 600 python3 fuzz_protocol.py || true

- name: Export crashes
  run: python3 export_crashes.py

- name: Upload to Vulnesis
  run: vulnesis upload --file boofuzz-crashes.json`,
        troubleshooting: [
            { title: 'Connection refused at start', solution: 'Ensure the target service is running and accessible. Some services need a delay to start: add a sleep before session.fuzz().' },
            { title: 'Database not found after run', solution: 'Boofuzz writes results to boofuzz-results/ in the working directory. Pass db_filename explicitly to Session() to control the path.' },
        ],
    },

    // ── Pentest, Bug Bounty & Vulnerability Disclosure ─────────────────


    {
        name: 'PlexTrac',
        slug: 'plextrac',
        iconSlug: 'plextrac',
        type: 'saas',
        formats: ['JSON', 'CSV'],
        tagline: 'AI-assisted pentest reporting platform with centralised findings management and REST API export',
        description: 'Integrate PlexTrac with Vulnesis. Export pentest findings via the PlexTrac REST API, convert to Vulnetix-compatible format, and centralise vulnerability management across all engagements.',
        keywords: 'PlexTrac, pentest reporting, findings management, REST API, JSON export, Vulnesis',
        docsUrl: 'https://docs.plextrac.com/plextrac-documentation/api-documentation/getting-started',
        overview: 'PlexTrac is a pentest reporting and exposure management platform used by offensive security teams to document findings, generate client-ready reports, and track remediation. The REST API provides authenticated access to clients, reports, and findings. Authentication uses short-lived JWT tokens obtained by POSTing credentials to the authenticate endpoint.',
        whatItDoes: 'PlexTrac structures pentest findings as "flaws" within reports and clients, each carrying severity, description, recommendations, screenshots, and CVSS scores. The API lets you list all flaws for a report and retrieve each one as JSON for Vulnesis integration.',
        prerequisites: [
            'PlexTrac account with API access enabled',
            'PlexTrac instance URL, username, and password',
        ],
        saasExportSteps: [
            'Log in to your PlexTrac instance and navigate to Settings → API to confirm API access is enabled.',
            'Authenticate: POST to https://<instance>.plextrac.com/api/v1/authenticate, capture the returned token.',
            'List reports: GET /api/v1/client/{clientId}/report',
            'List findings: GET /api/v1/client/{clientId}/report/{reportId}/flaw',
            'Pipe the JSON through jq to map to Vulnesis format and upload.',
        ],
        saasExportCommand: `# Step 1: Authenticate
TOKEN=$(curl -s -X POST https://<instance>.plextrac.com/api/v1/authenticate \
  -H 'Content-Type: application/json' \
  -d '{"username":"<user>","password":"<pass>"}' | jq -r '.token')

# Step 2: List findings in a report
curl -s https://<instance>.plextrac.com/api/v1/client/<clientId>/report/<reportId>/flaw \
  -H "Authorization: Bearer \${TOKEN}" | jq '.' > plextrac-findings.json

vulnesis upload --file plextrac-findings.json`,
        troubleshooting: [
            { title: 'Token expired (401 Unauthorized)', solution: 'PlexTrac JWT tokens are valid for 15 minutes. Re-authenticate by POSTing to /api/v1/authenticate at the start of each pipeline run.' },
            { title: 'Empty findings array', solution: 'Verify the clientId and reportId are correct: IDs are GUIDs, not human-readable names. Use GET /api/v1/client to list all clients.' },
        ],
    },

    {
        name: 'Dradis',
        slug: 'dradis',
        iconSlug: 'dradis',
        type: 'saas',
        formats: ['JSON', 'XML'],
        tagline: 'Collaborative pentest reporting framework with a token-authenticated REST API for findings export',
        description: 'Integrate Dradis with Vulnesis. Use the Dradis REST API to export issues and evidence from pentest projects, then upload to Vulnesis for centralised vulnerability management.',
        keywords: 'Dradis, pentest reporting, REST API, issues, evidence, JSON export, Vulnesis',
        docsUrl: 'https://dradis.com/support/guides/rest_api/',
        overview: 'Dradis is an open-source and commercial collaboration framework for IT security teams that consolidates findings from Nessus, Burp Suite, Nmap, and manual testing into a single project workspace. The REST API, available in Dradis Pro, provides authenticated access to all project resources using static token-based authentication.',
        whatItDoes: 'Dradis organises pentest data as Issues (vulnerability definitions) attached to Nodes (target assets) via Evidence records. Each issue carries title, severity, description, and CVSSv3 score. The REST API returns JSON, letting you pull the full finding set for a project.',
        saasExportSteps: [
            'Navigate to your Dradis Pro instance → Account Settings → API token.',
            'Identify the numeric project ID from the project URL.',
            'List all issues: GET /pro/api/issues?project_id={id} (25 per page).',
            'Paginate with page[number]=2, page[number]=3, etc.',
            'Pipe JSON through a mapping script and upload to Vulnesis.',
        ],
        saasExportCommand: `DRADIS_TOKEN="your-api-token"
DRADIS_URL="https://your-dradis.example.com"
PROJECT_ID=42

# Export all issues for a project
curl -s "\${DRADIS_URL}/pro/api/issues?project_id=\${PROJECT_ID}" \
  -H "Authorization: Token token=\"\${DRADIS_TOKEN}\"" \
  -H 'Accept: application/json' | jq '.' > dradis-issues.json

vulnesis upload --file dradis-issues.json`,
        troubleshooting: [
            { title: '401 Unauthorized on every request', solution: 'The Authorization header must be: Authorization: Token token="<your-token>". Both "Token" and token="..." must appear.' },
            { title: 'Pagination missing findings', solution: 'The API returns 25 records per page. Iterate with page[number]=2, page[number]=3 until an empty array is returned.' },
        ],
    },

    {
        name: 'Faraday',
        slug: 'faraday',
        iconSlug: 'faraday',
        type: 'saas',
        formats: ['JSON'],
        tagline: 'Multi-user pentest IDE with Docker deployment and a REST API for vulnerability export',
        description: 'Integrate Faraday with Vulnesis. Deploy Faraday via Docker Compose, collect findings from your pentest team, and export vulnerabilities via the REST API for upload to Vulnesis.',
        keywords: 'Faraday, pentest workspace, Docker, REST API, vulnerability export, JSON, Vulnesis',
        docsUrl: 'https://docs.faradaysec.com/API-Server/',
        repoUrl: 'https://github.com/infobyte/faraday',
        installMethod: 'docker',
        installCommand: `docker compose up -d`,
        installNotes: 'Faraday deploys as a Docker Compose stack with web application, scheduler, and PostgreSQL services. The REST API lives under <code>/_api/v3/</code>. SARIF support was added in v4.4.0.',
        scanCommand: `# Authenticate and get token
FARADAY_URL="http://localhost:5985"
TOKEN=$(curl -s -X POST "\${FARADAY_URL}/_api/v3/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"changeme"}' | jq -r '.response.data.token')

# Export all vulnerabilities from a workspace
curl -s "\${FARADAY_URL}/_api/v3/ws/my_engagement/vulns" \
  -H "Authorization: Token \${TOKEN}" | jq '.vulnerabilities' > faraday-vulns.json`,
        scanExplainer: 'Faraday\'s workflow: upload source archive → schedule scan agents → review findings in UI → export vulnerabilities via API.',
        scanLanguage: 'bash',
        overview: 'Faraday is an integrated, multi-user penetration testing environment that aggregates findings from over 80 security tools (Nessus, Burp, Metasploit, Nmap) into shared workspaces. It deploys as a Docker Compose stack.',
        whatItDoes: 'Faraday stores findings as vulnerabilities within workspaces, each with severity, status, CVSS score, references, and tool attribution. The API lets you list all vulnerabilities in a workspace filtered by severity, status, or tool.',
        prerequisites: [
            'Docker and Docker Compose',
            'Faraday running (docker compose up -d)',
        ],
        ciSnippet: `- name: Export Faraday vulnerabilities
  env:
    FARADAY_URL: \${{ secrets.FARADAY_URL }}
    FARADAY_EMAIL: \${{ secrets.FARADAY_EMAIL }}
    FARADAY_PASS: \${{ secrets.FARADAY_PASS }}
    WORKSPACE: \${{ secrets.FARADAY_WORKSPACE }}
  run: |
    TOKEN=$(curl -s -X POST "\$FARADAY_URL/_api/v3/login" \
      -H 'Content-Type: application/json' \
      -d "{\"email\":\"$FARADAY_EMAIL\",\"password\":\"$FARADAY_PASS\"}" | jq -r '.response.data.token')
    curl -s "\$FARADAY_URL/_api/v3/ws/\$WORKSPACE/vulns" \
      -H "Authorization: Token \$TOKEN" | jq '.vulnerabilities' > faraday-vulns.json

- name: Upload to Vulnesis
  run: vulnesis upload --file faraday-vulns.json`,
        troubleshooting: [
            { title: 'Connection refused on port 5985', solution: 'Faraday\'s default port is 5985. Verify the Docker Compose stack is running with docker compose ps.' },
        ],
    },

    {
        name: 'Ghostwriter',
        slug: 'ghostwriter',
        iconSlug: 'ghostwriter',
        type: 'saas',
        formats: ['JSON', 'DOCX', 'XLSX'],
        tagline: 'SpecterOps pentest engagement platform with a GraphQL API for findings and report generation',
        description: 'Integrate Ghostwriter with Vulnesis. Deploy Ghostwriter via Docker Compose, use the GraphQL API to query findings from engagements, and export to Vulnesis.',
        keywords: 'Ghostwriter, SpecterOps, pentest management, GraphQL API, findings export, JSON, Vulnesis',
        docsUrl: 'https://www.ghostwriter.wiki/features/graphql-api',
        repoUrl: 'https://github.com/GhostManager/Ghostwriter',
        installMethod: 'docker',
        installCommand: `git clone https://github.com/GhostManager/Ghostwriter
cd Ghostwriter
python3 ghostwriter-cli.py install`,
        installNotes: 'Ghostwriter deploys as a Docker Compose stack. As of v3.0, Ghostwriter exposes a Hasura-powered GraphQL API providing real-time access to every data model.',
        scanCommand: `GW_URL="https://ghostwriter.example.com"
GW_TOKEN="your-jwt-token"

curl -s -X POST "\${GW_URL}/v1/graphql" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer \${GW_TOKEN}" \
  -d '{
    "query": "query GetFindings($projectId: bigint!) { reportFindingLink(where: {report: {project: {id: {_eq: $projectId}}}}) { id title severity description mitigation } }",
    "variables": {"projectId": 1}
  }' | jq '.data.reportFindingLink' > ghostwriter-findings.json`,
        scanExplainer: 'Send GraphQL queries to <code>/v1/graphql</code> with your JWT token. Each finding contains id, title, severity, description, impact, mitigation, and CVSS score.',
        scanLanguage: 'bash',
        overview: 'Ghostwriter is SpecterOps\'s open-source pentest engagement management and reporting platform. It manages clients, projects, findings libraries, infrastructure, domains, and report generation. The Hasura-powered GraphQL API provides real-time access to every data model.',
        whatItDoes: 'Ghostwriter stores findings as ReportFindingLink records with severity, title, description, impact, mitigation, CVSS score, and affected entities. The GraphQL API lets you query findings across all reports with flexible filtering by project, severity, or finding type.',
        prerequisites: [
            'Docker and Docker Compose',
            'JWT token from your Ghostwriter user profile',
        ],
        ciSnippet: `- name: Export Ghostwriter findings
  env:
    GW_URL: \${{ secrets.GW_URL }}
    GW_TOKEN: \${{ secrets.GW_TOKEN }}
    PROJECT_ID: \${{ secrets.GW_PROJECT_ID }}
  run: |
    curl -s -X POST "\$GW_URL/v1/graphql" \
      -H "Content-Type: application/json" \
      -H "Authorization: Bearer \$GW_TOKEN" \
      -d "{\"query\":\"query { reportFindingLink(where: {report: {project: {id: {_eq: \$PROJECT_ID}}}}) { id title severity description } }\"}" \
      | jq '.data.reportFindingLink' > ghostwriter-findings.json

- name: Upload to Vulnesis
  run: vulnesis upload --file ghostwriter-findings.json`,
        troubleshooting: [
            { title: 'GraphQL returns 401 or "invalid JWT"', solution: 'Generate a fresh JWT from your user profile. JWTs expire: check the exp claim with jwt.io.' },
        ],
    },

    {
        name: 'AttackForge',
        slug: 'attackforge',
        iconSlug: 'attackforge',
        type: 'saas',
        formats: ['JSON', 'CSV', 'XML'],
        tagline: 'Enterprise pentest management platform with a self-service RESTful API for findings automation',
        description: 'Integrate AttackForge with Vulnesis. Use the AttackForge Self-Service RESTful API to export vulnerability findings from projects, then upload to Vulnesis.',
        keywords: 'AttackForge, pentest management, REST API, vulnerability export, JSON, Vulnesis',
        docsUrl: 'https://support.attackforge.com/attackforge-enterprise/modules/self-service-restful-api',
        overview: 'AttackForge is an enterprise-grade pentest management platform that handles project scoping, scheduling, findings management, reporting, and remediation tracking. The Self-Service RESTful API provides programmatic access to all platform data.',
        whatItDoes: 'AttackForge stores pentest findings as vulnerabilities linked to projects, assets, and test cases. Each finding includes CVSS scoring, CWE/CVE references, proof-of-concept steps, screenshots, and remediation guidance. The REST API lets you pull findings for any project filtered by criticality.',
        saasExportSteps: [
            'Log in to AttackForge → Settings → API Keys to generate or retrieve your API key.',
            'List vulnerabilities: GET /api/ss/projects/{projectId}/vulnerabilities with X-SSAPI-KEY header.',
            'Filter by severity: add ?severity=Critical,High as query parameters.',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `AF_URL="https://your-instance.attackforge.com"
AF_APIKEY="your-api-key"
PROJECT_ID="abc123"

curl -s "\${AF_URL}/api/ss/projects/\${PROJECT_ID}/vulnerabilities" \
  -H "X-SSAPI-KEY: \${AF_APIKEY}" | jq '.' > attackforge-findings.json

vulnesis upload --file attackforge-findings.json`,
        ciSnippet: `- name: Export AttackForge findings
  env:
    AF_URL: \${{ secrets.AF_URL }}
    AF_APIKEY: \${{ secrets.AF_APIKEY }}
    PROJECT_ID: \${{ secrets.AF_PROJECT_ID }}
  run: |
    curl -s "\$AF_URL/api/ss/projects/\$PROJECT_ID/vulnerabilities" \
      -H "X-SSAPI-KEY: \$AF_APIKEY" > attackforge-findings.json

- name: Upload to Vulnesis
  run: vulnesis upload --file attackforge-findings.json`,
        troubleshooting: [
            { title: '403 Forbidden on API calls', solution: 'Ensure the API key has the correct scopes for the Self-Service API. Contact your AttackForge admin to verify the key has read access.' },
        ],
    },

    {
        name: 'HackerOne',
        slug: 'hackerone',
        iconSlug: 'hackerone',
        type: 'saas',
        formats: ['JSON', 'CSV'],
        tagline: 'Industry-leading bug bounty platform with a JSON REST API for exporting vulnerability reports',
        description: 'Integrate HackerOne with Vulnesis. Use the HackerOne API v1 to export vulnerability reports from your bug bounty programme and upload findings to Vulnesis.',
        keywords: 'HackerOne, bug bounty, vulnerability reports, REST API, JSON export, Vulnesis',
        docsUrl: 'https://api.hackerone.com/customer-resources/',
        overview: 'HackerOne operates the world\'s largest bug bounty and vulnerability disclosure community. Programme owners access their reports via the HackerOne API v1, which is REST-based, returns JSON, and uses HTTP Basic authentication with an API Token Identifier as the username and the API Token Value as the password.',
        whatItDoes: 'HackerOne reports include vulnerability type (weakness), severity (CVSS-based), state (new/triaged/resolved/duplicate), bounty amount, proof-of-concept, and researcher attribution. The API lets you list all reports with optional filters for state, severity, and date range.',
        prerequisites: [
            'HackerOne programme with API access',
            'API Token Identifier and Token Value (from Settings → API → Create API Token)',
        ],
        saasExportSteps: [
            'Create an API token in Settings → API → Create API Token. Note the identifier and secret.',
            'Use Basic Auth: identifier as username, secret as password.',
            'List reports: GET https://api.hackerone.com/v1/reports?filter[program][]=<handle>',
            'Paginate with page[number]=2&page[size]=100.',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `H1_IDENTIFIER="your-api-identifier"
H1_TOKEN="your-api-token"
PROGRAM="your-programme-handle"

curl -s "https://api.hackerone.com/v1/reports?filter[program][]=$PROGRAM&filter[state][]=triaged&page[size]=100" \
  -u "\${H1_IDENTIFIER}:\${H1_TOKEN}" | jq '.data' > h1-reports.json

vulnesis upload --file h1-reports.json`,
        ciSnippet: `- name: Export HackerOne reports
  env:
    H1_IDENTIFIER: \${{ secrets.H1_IDENTIFIER }}
    H1_TOKEN: \${{ secrets.H1_TOKEN }}
    H1_PROGRAM: \${{ secrets.H1_PROGRAM }}
  run: |
    curl -s "https://api.hackerone.com/v1/reports?filter[program][]=$H1_PROGRAM&filter[state][]=triaged&page[size]=100" \
      -u "$H1_IDENTIFIER:$H1_TOKEN" | jq '.data' > h1-reports.json

- name: Upload to Vulnesis
  run: vulnesis upload --file h1-reports.json`,
        troubleshooting: [
            { title: '401 Unauthorized', solution: 'Confirm you are using HTTP Basic Auth with the API Token Identifier as the username and API Token Value as the password, not your HackerOne login credentials.' },
            { title: 'Missing reports / truncated results', solution: 'The API returns 25 records per page by default. Add page[size]=100 (maximum) and loop through pages.' },
        ],
    },

    {
        name: 'Bugcrowd',
        slug: 'bugcrowd',
        iconSlug: 'bugcrowd',
        type: 'saas',
        formats: ['JSON', 'CSV'],
        tagline: 'Crowdsourced security testing platform with a versioned JSON API for submission export',
        description: 'Integrate Bugcrowd with Vulnesis. Use the Bugcrowd API to list and export vulnerability submissions from your security programme, then upload to Vulnesis.',
        keywords: 'Bugcrowd, bug bounty, vulnerability submissions, REST API, JSON export, Vulnesis',
        docsUrl: 'https://docs.bugcrowd.com/api/getting-started/',
        overview: 'Bugcrowd connects organisations with vetted security researchers for bug bounty, VDP, and pentest programmes. The Bugcrowd API follows the JSON:API specification and is versioned (current: 2024-08-15). Authentication uses API tokens passed as Authorization: Token TOKEN_USERNAME:TOKEN_PASSWORD.',
        whatItDoes: 'Bugcrowd submissions include vulnerability type, priority (P1–P5), state, researcher credit, target information, and proof-of-concept details. The /submissions endpoint supports rich filtering and pagination.',
        saasExportSteps: [
            'Create API credentials in Settings → API Tokens. Copy TOKEN_USERNAME and TOKEN_PASSWORD.',
            'List submissions: GET https://api.bugcrowd.com/submissions?filter[target][program]=<programme-code>',
            'Paginate with page[limit]=100&page[offset]=0.',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `BC_USER="your-token-username"
BC_PASS="your-token-password"
PROGRAM="your-programme-code"

curl -s "https://api.bugcrowd.com/submissions?filter[target][program]=\${PROGRAM}&page[limit]=100" \
  -H "Authorization: Token \${BC_USER}:\${BC_PASS}" \
  -H "Bugcrowd-Version: 2024-08-15" \
  -H "Accept: application/vnd.bugcrowd+json" | jq '.data' > bugcrowd-submissions.json

vulnesis upload --file bugcrowd-submissions.json`,
        troubleshooting: [
            { title: '401 Unauthorized or invalid token format', solution: 'The Authorization header must be: Authorization: Token TOKEN_USERNAME:TOKEN_PASSWORD. The Accept header must also be: application/vnd.bugcrowd+json.' },
        ],
    },

    {
        name: 'Intigriti',
        slug: 'intigriti-pentest',
        iconSlug: 'intigriti',
        type: 'saas',
        formats: ['JSON', 'CSV', 'PDF'],
        tagline: 'Europe\'s largest bug bounty and agile pentesting platform with a bearer-token REST API',
        description: 'Integrate Intigriti with Vulnesis. Use the Intigriti REST API to retrieve validated vulnerability submissions from your programme and upload findings to Vulnesis.',
        keywords: 'Intigriti, bug bounty, Europe, vulnerability submissions, REST API, JSON export, Vulnesis',
        docsUrl: 'https://kb.intigriti.com/en/articles/6117846-intigriti-api',
        overview: 'Intigriti is Europe\'s leading bug bounty and agile pentesting platform. The company API provides OAuth 2.0-based authentication. You obtain a bearer token and pass it in the Authorization header. Rate limits cap reads at 600 requests/minute.',
        whatItDoes: 'Intigriti submission objects contain vulnerability title, severity (5-point scale), state (accepted/closed/duplicate), affected endpoint, vulnerability type, CVSS vector, researcher credit, and proof-of-concept attachments.',
        saasExportSteps: [
            'Create API credentials in Settings → Company API. Note client ID and client secret.',
            'Exchange credentials for a bearer token via OAuth: POST to https://login.intigriti.com/connect/token.',
            'List submissions: GET https://api.intigriti.com/external/researcher/v1/submissions?status=accepted',
            'Paginate using nextPageToken from the response.',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Exchange client credentials for bearer token
ACCESS_TOKEN=$(curl -s -X POST "https://login.intigriti.com/connect/token" \
  -d "grant_type=client_credentials&client_id=\${INTIGRITI_CLIENT_ID}&client_secret=\${INTIGRITI_SECRET}&scope=external_api" \
  | jq -r '.access_token')

curl -s "https://api.intigriti.com/external/researcher/v1/submissions?status=accepted" \
  -H "Authorization: Bearer \${ACCESS_TOKEN}" | jq '.records' > intigriti-submissions.json

vulnesis upload --file intigriti-submissions.json`,
        troubleshooting: [
            { title: 'Token exchange returns 401 or invalid_client', solution: 'Verify the client ID and secret are correct. Ensure the scope includes external_api. Credentials are created under Company Settings → API.' },
        ],
    },

    {
        name: 'YesWeHack',
        slug: 'yeswehack',
        iconSlug: 'yeswehack',
        type: 'saas',
        formats: ['JSON', 'CSV', 'XLS', 'PDF'],
        tagline: 'European VDP and bug bounty platform with Personal Access Token API and multi-format export',
        description: 'Integrate YesWeHack with Vulnesis. Use the YesWeHack REST API with a Personal Access Token to export vulnerability reports from your programme.',
        keywords: 'YesWeHack, bug bounty, VDP, Europe, REST API, JSON export, Vulnesis',
        docsUrl: 'https://api.yeswehack.com/doc',
        overview: 'YesWeHack is a French cybersecurity company operating one of Europe\'s largest bug bounty and VDP platforms. The API uses Personal Access Tokens (PAT) passed in the X-AUTH-TOKEN header. The Vulnerability Center centralises all reports and can export data as CSV, XLS, JSON, or PDF.',
        whatItDoes: 'YesWeHack reports include vulnerability category, severity, status, CVSS score, affected endpoint, and researcher details. The API lets programme managers pull reports with filters for programme, status, and date range.',
        saasExportSteps: [
            'Log in to YesWeHack → Account Settings → Personal Access Tokens → Create Token.',
            'Add header X-AUTH-TOKEN: <token> to all API requests.',
            'List reports: GET https://api.yeswehack.com/reports?program=<slug>&page=1&nb_results=100',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `YWH_TOKEN="your-personal-access-token"
PROGRAM="your-programme-slug"

curl -s "https://api.yeswehack.com/reports?program=\${PROGRAM}&page=1&nb_results=100" \
  -H "X-AUTH-TOKEN: \${YWH_TOKEN}" | jq '.items' > yeswehack-reports.json

vulnesis upload --file yeswehack-reports.json`,
        troubleshooting: [
            { title: '403 Forbidden on API requests', solution: 'YesWeHack PATs are scoped. Ensure the token was created with read access to reports. The X-AUTH-TOKEN header is case-sensitive.' },
        ],
    },

    {
        name: 'Synack',
        slug: 'synack',
        iconSlug: 'synack',
        type: 'saas',
        formats: ['JSON', 'PDF', 'CSV'],
        tagline: 'Managed crowdsourced penetration testing platform with vetted researchers and API-accessible findings',
        description: 'Integrate Synack with Vulnesis. Export validated pentest findings from the Synack Platform via the REST API or managed CSV export, then upload to Vulnesis.',
        keywords: 'Synack, crowdsourced pentest, managed security testing, API export, findings, Vulnesis',
        docsUrl: 'https://www.synack.com/platform/',
        overview: 'Synack combines a vetted global researcher network (the Synack Red Team) with an AI-powered attack surface platform. Organisations receive rigorously validated vulnerability findings with full proof-of-concept, exploitation steps, and CVSS scoring. API access must be enabled by your Synack Customer Success Manager.',
        whatItDoes: 'Synack findings include vulnerability category, CVSS base score, exploitation steps, screenshots, patch verification status, and researcher attribution. The platform REST API provides programme owners with access to findings filtered by assessment, severity, status, and date.',
        saasExportSteps: [
            'Contact your Synack Customer Success Manager to enable API access.',
            'Authenticate using the provided OAuth 2.0 client credentials flow.',
            'List findings: GET https://api.synack.com/v1/assessments/{id}/findings',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `# Contact your Synack CSM to enable API access
TOKEN=$(curl -s -X POST "https://api.synack.com/oauth/token" \
  -d "grant_type=client_credentials&client_id=\${SYNACK_CLIENT_ID}&client_secret=\${SYNACK_SECRET}" \
  | jq -r '.access_token')

curl -s "https://api.synack.com/v1/assessments/\${ASSESSMENT_ID}/findings" \
  -H "Authorization: Bearer \${TOKEN}" | jq '.findings' > synack-findings.json

vulnesis upload --file synack-findings.json`,
        troubleshooting: [
            { title: 'API access not available', solution: 'Synack API access is not enabled by default: contact your Synack Customer Success Manager. API credentials are provisioned separately from platform login.' },
        ],
    },

    {
        name: 'Cobalt',
        slug: 'cobalt-pentest',
        iconSlug: 'cobalt',
        type: 'saas',
        formats: ['JSON', 'CSV'],
        tagline: 'Pentest-as-a-Service platform with a public REST API v2 for findings, assets, and pentests',
        description: 'Integrate Cobalt with Vulnesis. Use the Cobalt REST API v2 to pull pentest findings across your assets and engagements, then upload to Vulnesis.',
        keywords: 'Cobalt, PtaaS, pentest-as-a-service, REST API, findings export, JSON, Vulnesis',
        docsUrl: 'https://docs.cobalt.io/cobalt-api/',
        overview: 'Cobalt is a Pentest-as-a-Service (PtaaS) platform that connects organisations with a curated network of skilled pentesters. The Cobalt REST API v2 provides programme owners with access to their organisation\'s assets, pentests, findings, and events. Authentication requires two tokens: a personal API token and an organisation token.',
        whatItDoes: 'Cobalt findings include title, severity (critical/high/medium/low/informational), state (triaging/need_fix/check_fix/valid/invalid/duplicate), description, suggested fix, CVSS score, and associated asset.',
        saasExportSteps: [
            'Log in to Cobalt → Settings → API Tokens → Generate New Token.',
            'Retrieve your organisation token from Settings → Organisation.',
            'List findings: GET https://api.us.cobalt.io/findings with both auth headers.',
            'Paginate using cursor from the pagination.next_page field.',
            'Upload to Vulnesis.',
        ],
        saasExportCommand: `COBALT_TOKEN="your-personal-api-token"
COBALT_ORG="your-org-token"

curl -s "https://api.us.cobalt.io/findings" \
  -H "Accept: application/vnd.cobalt.v2+json" \
  -H "Authorization: Bearer \${COBALT_TOKEN}" \
  -H "X-Org-Token: \${COBALT_ORG}" | jq '.data' > cobalt-findings.json

vulnesis upload --file cobalt-findings.json`,
        ciSnippet: `- name: Export Cobalt findings
  env:
    COBALT_TOKEN: \${{ secrets.COBALT_TOKEN }}
    COBALT_ORG: \${{ secrets.COBALT_ORG }}
  run: |
    curl -s "https://api.us.cobalt.io/findings" \
      -H "Accept: application/vnd.cobalt.v2+json" \
      -H "Authorization: Bearer \$COBALT_TOKEN" \
      -H "X-Org-Token: \$COBALT_ORG" | jq '.data' > cobalt-findings.json

- name: Upload to Vulnesis
  run: vulnesis upload --file cobalt-findings.json`,
        troubleshooting: [
            { title: '401 Unauthorized, missing or invalid tokens', solution: 'The Cobalt API v2 requires BOTH the Authorization: Bearer <personal-token> AND X-Org-Token: <org-token> headers.' },
            { title: 'EU customers receiving connection errors', solution: 'EU customers must use https://api.eu.cobalt.io instead of https://api.us.cobalt.io.' },
        ],
    },
]

export function getSastToolBySlug(slug: string): SastToolMeta | undefined {
    return sastTools.find(t => t.slug === slug)
}

export function getCliTools(): SastToolMeta[] {
    return sastTools.filter(t => t.type === 'cli')
}

export function getSaasTools(): SastToolMeta[] {
    return sastTools.filter(t => t.type === 'saas')
}

export function getRelatedTools(currentSlug: string, limit = 8): SastToolMeta[] {
    return sastTools.filter(t => t.slug !== currentSlug).slice(0, limit)
}

/**
 * The job that turns the reports each scanner job uploads into ScannerRun and
 * snapshot records in Vulnesis, attributed to the tool that produced them
 * rather than to Vulnesis.
 *
 * It is written once per workflow, not once per tool: `gha upload` reads every
 * artifact the run produced in a single call, so adding a second scanner means
 * adding a job and one entry to `needs`.
 *
 * Three details are load-bearing and all three fail quietly when wrong:
 * `needs` must name every scanner job, `if: always()` keeps one failing
 * scanner from suppressing everyone else's results, and `actions: read` is
 * what lets the CLI list the run's artifacts.
 */
export const vulnetixPublishJob = `publish:
  name: Publish to Vulnesis
  runs-on: ubuntu-latest
  needs: [scan]        # every scanner job, or its report is never published
  if: always()         # or one failing scanner suppresses all the others
  permissions:
    contents: read
    actions: read      # required to list the run's artifacts
  env:
    VULNESIS_ORG_ID: \${{ secrets.VULNESIS_ORG_ID }}
    VULNESIS_API_KEY: \${{ secrets.VULNESIS_API_KEY }}
  steps:
    - uses: actions/checkout@v5
    - name: Install Vulnesis CLI
      run: |
        curl -fsSL https://cli.vulnes.is/install.sh | sh -s -- --install-dir "$HOME/.local/bin"
        echo "$HOME/.local/bin" >> "$GITHUB_PATH"
    - name: Publish scanner reports
      env:
        GITHUB_TOKEN: \${{ github.token }}
      run: vulnesis gha upload --org-id "$VULNESIS_ORG_ID" --json`

/**
 * True when a tool's CI snippet hands its report to the publish job via a
 * workflow artifact. Snippets for tools whose output is a proprietary format
 * still call `vulnesis upload` directly, and must not be shown alongside a
 * publish job that would never see their file.
 */
export function publishesViaArtifact(snippet?: string): boolean {
    return !!snippet && snippet.includes('actions/upload-artifact')
}
