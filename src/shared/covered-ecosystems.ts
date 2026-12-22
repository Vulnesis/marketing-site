// The ecosystem chips: operating systems, languages, package managers,
// platforms, CI/CD and security tools Vulnesis covers, each with the iconify
// mark (devicon, Simple Icons, Material Design or Carbon) it is drawn with.
//
// Moved out of HomePage.vue, where it was a page-private array, so the
// /integrations ecosystem section (#ecosystem) and anything else that shows the
// wall read one list.

export type EcosystemCategory = 'OS' | 'Mobile' | 'Language' | 'Package Manager' | 'Platform' | 'CI/CD' | 'Security'

export interface CoveredEcosystem {
    name: string
    category: EcosystemCategory
    icon: string
}

export const COVERED_ECOSYSTEMS: CoveredEcosystem[] = [
    // Operating Systems & Linux Distributions
    { name: 'AlmaLinux', category: 'OS', icon: 'devicon:linux' },
    { name: 'Alpine Linux', category: 'OS', icon: 'devicon:docker' },
    { name: 'Amazon Linux', category: 'OS', icon: 'devicon:amazonwebservices-wordmark' },
    { name: 'Android', category: 'Mobile', icon: 'devicon:android' },
    { name: 'Debian GNU/Linux', category: 'OS', icon: 'devicon:debian' },
    { name: 'Fedora', category: 'OS', icon: 'devicon:linux' },
    { name: 'iOS', category: 'Mobile', icon: 'devicon:apple' },
    { name: 'macOS', category: 'OS', icon: 'devicon:apple' },
    { name: 'Red Hat Enterprise Linux', category: 'OS', icon: 'devicon:redhat' },
    { name: 'Ubuntu OS', category: 'OS', icon: 'devicon:ubuntu' },
    { name: 'Windows', category: 'OS', icon: 'devicon:windows11' },

    // Languages
    { name: 'C', category: 'Language', icon: 'devicon:c' },
    { name: 'C++', category: 'Language', icon: 'devicon:cplusplus' },
    { name: 'C#', category: 'Language', icon: 'devicon:csharp' },
    { name: 'Go', category: 'Language', icon: 'devicon:go' },
    { name: 'Java', category: 'Language', icon: 'devicon:java' },
    { name: 'JavaScript', category: 'Language', icon: 'devicon:javascript' },
    { name: 'Kotlin', category: 'Language', icon: 'devicon:kotlin' },
    { name: 'PHP', category: 'Language', icon: 'devicon:php' },
    { name: 'Python', category: 'Language', icon: 'devicon:python' },
    { name: 'Ruby', category: 'Language', icon: 'devicon:ruby' },
    { name: 'Rust', category: 'Language', icon: 'devicon:rust' },
    { name: 'Swift', category: 'Language', icon: 'devicon:swift' },
    { name: 'TypeScript', category: 'Language', icon: 'devicon:typescript' },

    // Package Managers
    { name: 'Cargo (crates.io)', category: 'Package Manager', icon: 'devicon:rust' },
    { name: 'Composer', category: 'Package Manager', icon: 'devicon:php' },
    { name: 'Go modules', category: 'Package Manager', icon: 'devicon:go' },
    { name: 'Maven Central', category: 'Package Manager', icon: 'devicon:java' },
    { name: 'npm', category: 'Package Manager', icon: 'devicon:npm-wordmark' },
    { name: 'NuGet', category: 'Package Manager', icon: 'devicon:csharp' },
    { name: 'pip (PyPI)', category: 'Package Manager', icon: 'devicon:python' },
    { name: 'RubyGems', category: 'Package Manager', icon: 'devicon:ruby' },

    // Platforms
    { name: 'Docker', category: 'Platform', icon: 'devicon:docker' },
    { name: 'Kubernetes', category: 'Platform', icon: 'devicon:kubernetes' },
    { name: 'AWS', category: 'Platform', icon: 'devicon:amazonwebservices-wordmark' },
    { name: 'Azure', category: 'Platform', icon: 'devicon:azure' },
    { name: 'GCP', category: 'Platform', icon: 'devicon:googlecloud' },

    // CI/CD
    { name: 'GitHub Actions', category: 'CI/CD', icon: 'mdi:github' },
    { name: 'GitLab CI', category: 'CI/CD', icon: 'devicon:gitlab' },
    { name: 'Bitbucket Pipelines', category: 'CI/CD', icon: 'devicon:bitbucket' },
    { name: 'Jenkins', category: 'CI/CD', icon: 'devicon:jenkins' },

    // Security Tools
    { name: 'GitHub CodeQL', category: 'Security', icon: 'mdi:github' },
    { name: 'Snyk', category: 'Security', icon: 'simple-icons:snyk' },
    { name: 'SonarQube', category: 'Security', icon: 'simple-icons:sonarqube' },
    { name: 'Trivy', category: 'Security', icon: 'carbon:security' },
    { name: 'Blackduck', category: 'Security', icon: 'carbon:security' },
    { name: 'OpenText Fortify', category: 'Security', icon: 'carbon:security-services' },
    { name: 'Wiz', category: 'Security', icon: 'carbon:cloud-services' },
    { name: 'Checkmarx', category: 'Security', icon: 'carbon:security' },
]

/** Tools drawn as featured (dark) chips; matched as a substring of the chip name. */
export const FEATURED_TOOLS: string[] = ['GitHub', 'Wiz', 'Blackduck', 'OpenText Fortify', 'Snyk', 'SonarQube']

export const isFeaturedEcosystem = (eco: CoveredEcosystem): boolean =>
    FEATURED_TOOLS.some(f => eco.name.includes(f))

export interface EcosystemGroup {
    category: EcosystemCategory
    label: string
    items: CoveredEcosystem[]
}

/** Row labels for the grouped wall, in display order. */
export const ECOSYSTEM_GROUP_LABELS: { category: EcosystemCategory; label: string }[] = [
    { category: 'OS', label: 'Operating systems' },
    { category: 'Mobile', label: 'Mobile' },
    { category: 'Language', label: 'Languages' },
    { category: 'Package Manager', label: 'Package managers' },
    { category: 'Platform', label: 'Platforms' },
    { category: 'CI/CD', label: 'CI/CD' },
    { category: 'Security', label: 'Security tools' },
]

/** The wall grouped by category, skipping any category passed in `omit`. */
export const ecosystemGroups = (omit: EcosystemCategory[] = []): EcosystemGroup[] =>
    ECOSYSTEM_GROUP_LABELS
        .filter(g => !omit.includes(g.category))
        .map(g => ({ ...g, items: COVERED_ECOSYSTEMS.filter(e => e.category === g.category) }))
        .filter(g => g.items.length > 0)
