export type PackageFirewallMode = 'native' | 'filter' | 'gate'

export interface PackageFirewallEcosystem {
    id: string
    name: string
    prefix: string
    icon: string
    mode: PackageFirewallMode
    status: 'live' | 'planned'
    /** Free on every plan: only go-dev and aur. Every other ecosystem needs the Package Firewall add-on. */
    free: boolean
}

export const packageFirewallEcosystems: PackageFirewallEcosystem[] = [
    { id: 'go', name: 'Go', prefix: '/', icon: 'mdi-language-go', mode: 'native', status: 'live', free: false },
    { id: 'go-dev', name: 'pkg.go.dev API', prefix: '/go-dev', icon: 'mdi-language-go', mode: 'filter', status: 'live', free: true },
    { id: 'npm', name: 'npm', prefix: '/npm', icon: 'mdi-npm', mode: 'filter', status: 'live', free: false },
    { id: 'pypi', name: 'PyPI', prefix: '/pypi', icon: 'mdi-language-python', mode: 'filter', status: 'live', free: false },
    { id: 'cargo', name: 'Cargo', prefix: '/cargo', icon: 'mdi-language-rust', mode: 'filter', status: 'live', free: false },
    { id: 'gem', name: 'RubyGems', prefix: '/gem', icon: 'mdi-language-ruby', mode: 'filter', status: 'live', free: false },
    { id: 'hex', name: 'Hex', prefix: '/hex', icon: 'mdi-hexagon-outline', mode: 'gate', status: 'live', free: false },
    { id: 'pub', name: 'pub.dev', prefix: '/pub', icon: 'mdi-language-dart', mode: 'filter', status: 'live', free: false },
    { id: 'maven', name: 'Maven', prefix: '/maven', icon: 'mdi-language-java', mode: 'filter', status: 'live', free: false },
    { id: 'nuget', name: 'NuGet', prefix: '/nuget', icon: 'mdi-dot-net', mode: 'filter', status: 'live', free: false },
    { id: 'composer', name: 'Composer', prefix: '/composer', icon: 'mdi-language-php', mode: 'filter', status: 'live', free: false },
    { id: 'conan', name: 'Conan', prefix: '/conan', icon: 'mdi-cube-outline', mode: 'gate', status: 'live', free: false },
    { id: 'conda', name: 'Conda', prefix: '/conda', icon: 'mdi-snake', mode: 'filter', status: 'live', free: false },
    { id: 'cran', name: 'CRAN', prefix: '/cran', icon: 'mdi-language-r', mode: 'filter', status: 'live', free: false },
    { id: 'julia', name: 'Julia', prefix: '/julia', icon: 'mdi-language-julia', mode: 'gate', status: 'live', free: false },
    { id: 'oci', name: 'Docker / OCI', prefix: '/v2', icon: 'mdi-docker', mode: 'gate', status: 'live', free: false },
    { id: 'debian', name: 'Debian / Ubuntu', prefix: '/debian', icon: 'mdi-debian', mode: 'gate', status: 'live', free: false },
    { id: 'rpm', name: 'RPM', prefix: '/rpm', icon: 'mdi-redhat', mode: 'gate', status: 'live', free: false },
    { id: 'alpine', name: 'Alpine', prefix: '/alpine', icon: 'mdi-linux', mode: 'gate', status: 'live', free: false },
    { id: 'aur', name: 'AUR', prefix: '/aur', icon: 'mdi-arch', mode: 'filter', status: 'live', free: true },
    { id: 'arch', name: 'Arch Linux', prefix: '/arch', icon: 'mdi-arch', mode: 'gate', status: 'live', free: false },
    { id: 'homebrew', name: 'Homebrew', prefix: '/homebrew', icon: 'mdi-beer-outline', mode: 'filter', status: 'live', free: false },
    { id: 'helm', name: 'Helm', prefix: '/helm', icon: 'mdi-ship-wheel', mode: 'filter', status: 'live', free: false },
    { id: 'chef', name: 'Chef', prefix: '/chef', icon: 'mdi-chef-hat', mode: 'filter', status: 'live', free: false },
    { id: 'terraform', name: 'Terraform', prefix: '/terraform', icon: 'mdi-terraform', mode: 'filter', status: 'live', free: false },
]

export const freePackageFirewallEcosystems = () =>
    packageFirewallEcosystems.filter(ecosystem => ecosystem.free)

export const addonPackageFirewallEcosystems = () =>
    packageFirewallEcosystems.filter(ecosystem => !ecosystem.free)

export const livePackageFirewallEcosystems = () =>
    packageFirewallEcosystems.filter(ecosystem => ecosystem.status === 'live')

export const packageFirewallName = (id?: string | null) =>
    packageFirewallEcosystems.find(ecosystem => ecosystem.id === id)?.name ?? id ?? '-'
