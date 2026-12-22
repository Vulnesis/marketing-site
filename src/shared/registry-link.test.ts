import { describe, expect, it } from 'vitest'
import { ecosystemIcon, registryLabel, registryUrlFor } from './registry-link'

const PKG = 'some-package'

describe('registryUrlFor', () => {
    it('returns null when the ecosystem is null or undefined', () => {
        expect(registryUrlFor(null, PKG)).toBeNull()
        expect(registryUrlFor(undefined, PKG)).toBeNull()
    })

    it('links GitHub and GitLab packages to their host', () => {
        expect(registryUrlFor('github', PKG)).toBe(`https://github.com/${PKG}`)
        expect(registryUrlFor('gitlab', PKG)).toBe(`https://gitlab.com/${PKG}`)
    })

    it.each([
        ['npm', `https://www.npmjs.com/package/${PKG}`],
        ['pypi', `https://pypi.org/project/${PKG}`],
        ['nuget', `https://www.nuget.org/packages/${PKG}`],
        ['go', `https://pkg.go.dev/${PKG}`],
        ['golang', `https://pkg.go.dev/${PKG}`],
        ['cargo', `https://crates.io/crates/${PKG}`],
        ['crates', `https://crates.io/crates/${PKG}`],
        ['composer', `https://packagist.org/packages/${PKG}`],
        ['packagist', `https://packagist.org/packages/${PKG}`],
        ['rubygems', `https://rubygems.org/gems/${PKG}`],
        ['gems', `https://rubygems.org/gems/${PKG}`],
        ['hex', `https://hex.pm/packages/${PKG}`],
        ['pub', `https://pub.dev/packages/${PKG}`],
        ['cocoapods', `https://cocoapods.org/pods/${PKG}`],
        ['homebrew', `https://formulae.brew.sh/formula/${PKG}`],
    ])('maps %s to its registry URL', (ecosystem, url) => {
        expect(registryUrlFor(ecosystem, PKG)).toBe(url)
    })

    it('turns the Maven group separator into a path', () => {
        expect(registryUrlFor('maven', 'org.apache:commons')).toBe('https://search.maven.org/artifact/org.apache/commons')
    })

    it('returns null for an unknown ecosystem', () => {
        expect(registryUrlFor('unknown', PKG)).toBeNull()
    })
})

describe('ecosystemIcon', () => {
    it('returns the package-variant icon when the ecosystem is null or undefined', () => {
        expect(ecosystemIcon(null)).toBe('mdi-package-variant')
        expect(ecosystemIcon(undefined)).toBe('mdi-package-variant')
    })

    it.each([
        ['npm', 'mdi-nodejs'],
        ['pypi', 'mdi-language-python'],
        ['maven', 'mdi-language-java'],
        ['nuget', 'mdi-dot-net'],
        ['go', 'mdi-language-go'],
        ['golang', 'mdi-language-go'],
        ['cargo', 'mdi-language-rust'],
        ['crates', 'mdi-language-rust'],
        ['composer', 'mdi-language-php'],
        ['packagist', 'mdi-language-php'],
        ['rubygems', 'mdi-language-ruby'],
        ['gems', 'mdi-language-ruby'],
        ['hex', 'mdi-alpha-e-circle'],
        ['pub', 'mdi-language-dart'],
        ['cocoapods', 'mdi-language-swift'],
        ['homebrew', 'mdi-beer-outline'],
    ])('maps %s to the %s icon', (ecosystem, icon) => {
        expect(ecosystemIcon(ecosystem)).toBe(icon)
    })

    it('returns the package-variant icon for an unknown ecosystem', () => {
        expect(ecosystemIcon('unknown')).toBe('mdi-package-variant')
    })
})

describe('registryLabel', () => {
    it('returns Registry when the ecosystem is null or undefined', () => {
        expect(registryLabel(null)).toBe('Registry')
        expect(registryLabel(undefined)).toBe('Registry')
    })

    it.each([
        ['npm', 'npm'],
        ['pypi', 'PyPI'],
        ['maven', 'Maven'],
        ['nuget', 'NuGet'],
        ['go', 'Go'],
        ['golang', 'Go'],
        ['cargo', 'Crates.io'],
        ['crates', 'Crates.io'],
        ['composer', 'Packagist'],
        ['packagist', 'Packagist'],
        ['rubygems', 'RubyGems'],
        ['gems', 'RubyGems'],
        ['homebrew', 'Homebrew'],
        ['github', 'GitHub Packages'],
        ['gitlab', 'GitLab Packages'],
    ])('labels %s as %s', (ecosystem, label) => {
        expect(registryLabel(ecosystem)).toBe(label)
    })

    it('returns the raw input for an unknown ecosystem', () => {
        expect(registryLabel('unknown')).toBe('unknown')
        expect(registryLabel('Custom-Registry')).toBe('Custom-Registry')
    })
})