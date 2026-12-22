/** Registry and ecosystem helpers for package links and icons. */

export const registryUrlFor = (ecosystem: string | null | undefined, packageName: string): string | null => {
    if (!ecosystem) return null

    const ec = ecosystem.toLowerCase()
    
    // GitHub / GitLab registries
    if (ec === 'github' || ec === 'gitlab') {
        return `https://${ec}.com/${packageName}`
    }

    switch (ec) {
    case 'npm': return `https://www.npmjs.com/package/${packageName}`
    case 'pypi': return `https://pypi.org/project/${packageName}`
    case 'maven': return `https://search.maven.org/artifact/${packageName.replace(':', '/')}`
    case 'nuget': return `https://www.nuget.org/packages/${packageName}`
    case 'go': return `https://pkg.go.dev/${packageName}`
    case 'golang': return `https://pkg.go.dev/${packageName}`
    case 'cargo': return `https://crates.io/crates/${packageName}`
    case 'crates': return `https://crates.io/crates/${packageName}`
    case 'composer': return `https://packagist.org/packages/${packageName}`
    case 'packagist': return `https://packagist.org/packages/${packageName}`
    case 'rubygems': return `https://rubygems.org/gems/${packageName}`
    case 'gems': return `https://rubygems.org/gems/${packageName}`
    case 'hex': return `https://hex.pm/packages/${packageName}`
    case 'pub': return `https://pub.dev/packages/${packageName}`
    case 'cocoapods': return `https://cocoapods.org/pods/${packageName}`
    case 'homebrew': return `https://formulae.brew.sh/formula/${packageName}`
    default: return null
    }
}

export const ecosystemIcon = (ecosystem: string | null | undefined): string => {
    if (!ecosystem) return 'mdi-package-variant'

    switch (ecosystem.toLowerCase()) {
    case 'npm': return 'mdi-nodejs'
    case 'pypi': return 'mdi-language-python'
    case 'maven': return 'mdi-language-java'
    case 'nuget': return 'mdi-dot-net'
    case 'go': case 'golang': return 'mdi-language-go'
    case 'cargo': case 'crates': return 'mdi-language-rust'
    case 'composer': case 'packagist': return 'mdi-language-php'
    case 'rubygems': case 'gems': return 'mdi-language-ruby'
    case 'hex': return 'mdi-alpha-e-circle'
    case 'pub': return 'mdi-language-dart'
    case 'cocoapods': return 'mdi-language-swift'
    case 'homebrew': return 'mdi-beer-outline'
    default: return 'mdi-package-variant'
    }
}

export const registryLabel = (ecosystem: string | null | undefined): string => {
    if (!ecosystem) return 'Registry'
    const ec = ecosystem.toLowerCase()
    if (ec === 'npm') return 'npm'
    if (ec === 'pypi') return 'PyPI'
    if (ec === 'maven') return 'Maven'
    if (ec === 'nuget') return 'NuGet'
    if (ec === 'go' || ec === 'golang') return 'Go'
    if (ec === 'cargo' || ec === 'crates') return 'Crates.io'
    if (ec === 'composer' || ec === 'packagist') return 'Packagist'
    if (ec === 'rubygems' || ec === 'gems') return 'RubyGems'
    if (ec === 'homebrew') return 'Homebrew'
    if (ec === 'github') return 'GitHub Packages'
    if (ec === 'gitlab') return 'GitLab Packages'
    
    return ecosystem
}
