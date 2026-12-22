/**
 * Package Firewall quickstart playbooks, one per live ecosystem.
 *
 * Consumed by BOTH the Vue quickstart section
 * (src/components/firewall/FirewallQuickstartSection.vue) and the SSR bot
 * pages (src/ssr/pages.ts). Bots and humans must see the same commands,
 * serving different content to crawlers is cloaking and tanks rankings.
 *
 * Source of truth for the commands is the CLI docs site
 * (cli/website/content/docs/enterprise/package-firewall/<ecosystem>.md).
 * Keep the two in sync when registry behaviour changes.
 */

export interface PackageFirewallQuickstart {
    /** Matches packageFirewallEcosystems ids in package-firewall-config.ts */
    id: string
    /** Tab label override when the config name doesn't fit the playbook scope */
    title?: string
    /** Prism grammar for the code block */
    lang: string
    /** One-liner shown above the snippet: mode, what the CLI writes, whether it is free or the add-on */
    description: string
    /** false = ecosystems the CLI does not configure yet (manual config) */
    automated: boolean
    code: string
}

export const packageFirewallQuickstarts: PackageFirewallQuickstart[] = [
    // ── Go proxy (add-on) and AUR (free) ──────────────────────────────────────────────────────
    {
        id: 'go',
        lang: 'bash',
        automated: true,
        description: 'Package Firewall add-on. Native GOPROXY module proxy, the CLI writes GOPROXY/GOAUTH to your shell rc and credentials to ~/.netrc, so vulnerable modules are filtered before go get ever sees them.',
        code: `# 1. Authenticate once: org UUID is the username, API key the password
vulnesis auth login --org-id "$VULNETIX_ORG_ID" --api-key "$VULNETIX_API_KEY"

# 2. Point the Go toolchain at the firewall. Writes ~/.netrc plus your
#    shell rc:  export GOPROXY="https://packages.vulnes.is"
#               export GOAUTH="netrc"
vulnesis package-firewall go

# 3. Pull modules as normal: blocked versions are filtered from the
#    module index, so the resolver never selects them
go get rsc.io/quote@v1.5.2
go mod download

# 4. Verify the toolchain picked it up
go env GOPROXY GOAUTH

# Bonus: the pkg.go.dev API is proxied too (free on every plan),
#   vulnesis package-firewall go-dev
# then point clients at https://packages.vulnes.is/go-dev/v1beta`,
    },
    {
        id: 'aur',
        title: 'Arch / AUR',
        lang: 'bash',
        automated: true,
        description: 'The AUR is free on every plan and the official pacman repos are part of the Package Firewall add-on. Covers AUR helpers (paru, yay) and the official pacman repos, malicious AUR packages are gated at download time so PKGBUILD signatures stay intact.',
        code: `# 1. Authenticate once: org UUID is the username, API key the password
vulnesis auth login --org-id "$VULNETIX_ORG_ID" --api-key "$VULNETIX_API_KEY"

# 2. Configure AUR helpers: folds AurUrl/AurRpcUrl into
#    ~/.config/paru/paru.conf and ~/.config/yay/config.json
#    (originals backed up as <file>.vulnetix.bak)
vulnesis package-firewall aur

# 3. Official repos: install the staged mirrorlist, then add
#      Include = /etc/pacman.d/vulnetix-mirrorlist
#    above the other Server lines in [core] and [extra] in /etc/pacman.conf
sudo cp ~/.config/vulnetix/package-firewall/arch-mirrorlist \\
  /etc/pacman.d/vulnetix-mirrorlist

# 4. Use as normal
paru -S some-aur-package
sudo pacman -Syu`,
    },

    // ── Package Firewall add-on ────────────────────────────────────────────────────────
    {
        id: 'npm',
        lang: 'bash',
        automated: true,
        description: 'Filter mode: blocked versions are removed from the packument, so npm, pnpm, and Yarn resolvers never even see them. One command writes the registry and auth into ~/.npmrc.',
        code: `# 1. Authenticate once: org UUID is the username, API key the password
vulnesis auth login --org-id "$VULNETIX_ORG_ID" --api-key "$VULNETIX_API_KEY"

# 2. Point npm at the firewall. Writes ~/.npmrc:
#      registry=https://packages.vulnes.is/npm/
#      //packages.vulnes.is/npm/:_auth=BASE64(org:key)
vulnesis package-firewall npm

# 3. Install as normal: blocked versions are filtered out of the
#    packument, so the resolver never selects them
npm install lodash

# 4. Pin a blocked version and the download answers with a semantic
#    status: 423 malware · 426 vulnerable · 425 cooldown · 428 bad actor

# 5. Verify
npm config get registry`,
    },
    {
        id: 'pypi',
        lang: 'bash',
        automated: true,
        description: 'Filter mode: blocked releases vanish from the PyPI Simple index. Works with pip, pip-tools, uv, and Poetry once the index URL points at the firewall.',
        code: `# 1. Authenticate once: org UUID is the username, API key the password
vulnesis auth login --org-id "$VULNETIX_ORG_ID" --api-key "$VULNETIX_API_KEY"

# 2. Point pip at the firewall. Writes ~/.config/pip/pip.conf:
#      [global]
#      index-url = https://ORG:KEY@packages.vulnes.is/pypi/simple/
vulnesis package-firewall pypi

# 3. Install as normal: pip, pip-tools, and uv all honour the index
pip install flask
uv pip install flask --index-url "https://packages.vulnes.is/pypi/simple/"

# 4. Verify
pip config list`,
    },
    {
        id: 'cargo',
        lang: 'bash',
        automated: true,
        description: 'Filter mode: blocked crate versions are removed from the sparse index (requires Cargo ≥ 1.74). The CLI replaces crates-io as a source and stores the token in credentials.toml.',
        code: `# 1. Authenticate once: org UUID is the username, API key the password
vulnesis auth login --org-id "$VULNETIX_ORG_ID" --api-key "$VULNETIX_API_KEY"

# 2. Replace crates-io with the firewall's sparse index (Cargo ≥ 1.74).
#    Writes ~/.cargo/config.toml:
#      [source.crates-io]  replace-with = "vulnetix"
#      [source.vulnetix]   registry = "sparse+https://packages.vulnes.is/cargo/"
#    and the Basic token into ~/.cargo/credentials.toml
vulnesis package-firewall cargo

# 3. Build as normal: blocked versions vanish from the index
cargo add serde
cargo build`,
    },
    {
        id: 'gem',
        lang: 'bash',
        automated: true,
        description: 'Filter mode: blocked gem versions are removed from the version index for both the gem CLI and Bundler.',
        code: `# 1. Authenticate once: org UUID is the username, API key the password
vulnesis auth login --org-id "$VULNETIX_ORG_ID" --api-key "$VULNETIX_API_KEY"

# 2. Point RubyGems at the firewall. Writes the source into ~/.gemrc
#    and the Bundler credential, equivalent to:
#      bundle config packages.vulnes.is ORG_UUID:API_KEY
vulnesis package-firewall gem

# 3. Install as normal
gem install rails
bundle install`,
    },
    {
        id: 'hex',
        lang: 'bash',
        automated: true,
        description: 'Gate mode: Hex’s signed registry index is served untouched so signature verification still passes; blocked versions are refused at tarball download instead.',
        code: `# 1. Authenticate once: org UUID is the username, API key the password
vulnesis auth login --org-id "$VULNETIX_ORG_ID" --api-key "$VULNETIX_API_KEY"

# 2. Set the Hex mirror. Writes ~/.config/vulnetix/package-firewall/hex.env:
#      export HEX_MIRROR="https://packages.vulnes.is/hex"
vulnesis package-firewall hex

# 3. Load the env, then fetch deps as normal, the signed index passes
#    verification untouched; blocked tarballs are refused at download
source ~/.config/vulnetix/package-firewall/hex.env
mix deps.get`,
    },
    {
        id: 'pub',
        lang: 'bash',
        automated: true,
        description: 'Filter mode via PUB_HOSTED_URL: blocked versions are removed from the package listing for both Dart and Flutter.',
        code: `# 1. Authenticate once: org UUID is the username, API key the password
vulnesis auth login --org-id "$VULNETIX_ORG_ID" --api-key "$VULNETIX_API_KEY"

# 2. Set the hosted URL. Writes ~/.config/vulnetix/package-firewall/pub.env:
#      export PUB_HOSTED_URL="https://packages.vulnes.is/pub"
vulnesis package-firewall pub

# 3. Load the env, then resolve as normal
source ~/.config/vulnetix/package-firewall/pub.env
dart pub get    # or: flutter pub get`,
    },
    {
        id: 'maven',
        lang: 'bash',
        automated: true,
        description: 'Filter mode: blocked versions are removed from maven-metadata.xml. The CLI writes a catch-all mirror plus server credentials into ~/.m2/settings.xml; Gradle uses the same URL with credentials in settings.gradle.',
        code: `# 1. Authenticate once: org UUID is the username, API key the password
vulnesis auth login --org-id "$VULNETIX_ORG_ID" --api-key "$VULNETIX_API_KEY"

# 2. Mirror all repositories through the firewall. Writes ~/.m2/settings.xml:
#      <mirror>  id=vulnetix-package-firewall  mirrorOf=*
#                url=https://packages.vulnes.is/maven/
#      <server>  username=ORG_UUID  password=API_KEY
vulnesis package-firewall maven

# 3. Resolve as normal: blocked versions are filtered from
#    maven-metadata.xml before the resolver reads it
mvn dependency:resolve

# Gradle: declare the same URL with credentials in settings.gradle
./gradlew build`,
    },
    {
        id: 'nuget',
        lang: 'bash',
        automated: true,
        description: 'Filter mode: blocked versions are removed from the v3 service index. The CLI clears the default sources and adds the firewall with credentials in NuGet.Config.',
        code: `# 1. Authenticate once: org UUID is the username, API key the password
vulnesis auth login --org-id "$VULNETIX_ORG_ID" --api-key "$VULNETIX_API_KEY"

# 2. Replace the default source. Writes ~/.nuget/NuGet/NuGet.Config:
#      <clear /> then adds
#      https://packages.vulnes.is/nuget/v3/index.json  + credentials
vulnesis package-firewall nuget

# 3. Restore as normal
dotnet restore
dotnet add package Newtonsoft.Json`,
    },
    {
        id: 'composer',
        lang: 'bash',
        automated: true,
        description: 'Filter mode: blocked versions are removed from the Composer repository metadata. The firewall repository replaces packagist.org globally.',
        code: `# 1. Authenticate once: org UUID is the username, API key the password
vulnesis auth login --org-id "$VULNETIX_ORG_ID" --api-key "$VULNETIX_API_KEY"

# 2. Replace packagist.org. Writes ~/.composer/config.json:
#      repositories.vulnetix = https://packages.vulnes.is/composer
#      repositories."packagist.org" = false
#      http-basic."packages.vulnes.is" = { ORG_UUID, API_KEY }
vulnesis package-firewall composer

# 3. Install as normal
composer require monolog/monolog
composer install`,
    },
    {
        id: 'conan',
        lang: 'bash',
        automated: true,
        description: 'Gate mode: revision metadata is served untouched; blocked package downloads are refused. The CLI writes the remote (and disables conancenter) in ~/.conan2/remotes.json.',
        code: `# 1. Authenticate once: org UUID is the username, API key the password
vulnesis auth login --org-id "$VULNETIX_ORG_ID" --api-key "$VULNETIX_API_KEY"

# 2. Add the firewall remote (Conan 2.x). Writes ~/.conan2/remotes.json,
#    "vulnetix" enabled, "conancenter" disabled, and the credentials
#    into ~/.conan2/credentials.json
vulnesis package-firewall conan

# 3. Install as normal: revision metadata passes untouched, blocked
#    package downloads are refused
conan install . --remote=vulnetix`,
    },
    {
        id: 'conda',
        lang: 'bash',
        automated: false,
        description: 'Filter mode: blocked versions are removed from repodata.json. CLI automation is not shipped yet: two files by hand, conda authenticates from ~/.netrc.',
        code: `# Conda setup is manual for now: conda reads ~/.netrc for auth.
# 1. Credentials
cat >> ~/.netrc <<'EOF'
machine packages.vulnes.is
login YOUR_ORG_UUID
password YOUR_API_KEY
EOF

# 2. Point the channels at the firewall
cat > ~/.condarc <<'EOF'
channels:
  - https://packages.vulnes.is/conda/main
  - https://packages.vulnes.is/conda/conda-forge
default_channels:
  - https://packages.vulnes.is/conda/main
EOF

# 3. Install as normal: blocked versions are filtered from repodata.json
conda install numpy`,
    },
    {
        id: 'cran',
        lang: 'bash',
        automated: true,
        description: 'Filter mode: blocked versions are removed from the PACKAGES index. The CLI sets the repo in ~/.Rprofile and switches downloads to libcurl so R authenticates from ~/.netrc.',
        code: `# 1. Authenticate once: org UUID is the username, API key the password
vulnesis auth login --org-id "$VULNETIX_ORG_ID" --api-key "$VULNETIX_API_KEY"

# 2. Point R at the firewall. Writes ~/.Rprofile:
#      options(repos = c(CRAN = "https://packages.vulnes.is/cran"))
#      options(download.file.method = "libcurl")   # auth via ~/.netrc
vulnesis package-firewall cran

# 3. Install as normal
Rscript -e 'install.packages("ggplot2")'`,
    },
    {
        id: 'julia',
        lang: 'bash',
        automated: false,
        description: 'Gate mode, the package server index is served untouched; blocked artifact downloads are refused. One env var, set before Julia starts.',
        code: `# Julia setup is one env var: it must be set before Julia starts.
export JULIA_PKG_SERVER="https://packages.vulnes.is/julia"

# Install as normal: the index passes untouched, blocked artifact
# downloads are refused
julia -e 'using Pkg; Pkg.add("Example")'`,
    },
    {
        id: 'homebrew',
        lang: 'bash',
        automated: true,
        description: 'Both the formula API and bottle downloads route through the firewall. NO_FALLBACK is required, without it Homebrew silently falls back to ghcr.io and bypasses the firewall.',
        code: `# 1. Authenticate once: org UUID is the username, API key the password
vulnesis auth login --org-id "$VULNETIX_ORG_ID" --api-key "$VULNETIX_API_KEY"

# 2. Writes ~/.config/vulnetix/package-firewall/homebrew.env:
#      HOMEBREW_API_DOMAIN       formula/cask API via the firewall
#      HOMEBREW_ARTIFACT_DOMAIN  bottle downloads via the firewall
#      HOMEBREW_ARTIFACT_DOMAIN_NO_FALLBACK=1
#    NO_FALLBACK matters: without it Homebrew silently falls back to
#    ghcr.io and bypasses the firewall entirely
vulnesis package-firewall homebrew

# 3. Load the env, then brew as normal
source ~/.config/vulnetix/package-firewall/homebrew.env
brew install wget

# 4. Verify
brew config | grep HOMEBREW_API_DOMAIN`,
    },

    // ── Package Firewall add-on, container, OS and infrastructure ────────────────────────────────────────────────────────────
    {
        id: 'oci',
        lang: 'bash',
        automated: false,
        description: 'Package Firewall add-on. Gate mode: manifests and digests are served untouched so image signatures still verify; blocked tags fail at pull. Manual config, requires root.',
        code: `# 1. Register the firewall as a registry mirror (requires root)
sudo tee /etc/docker/daemon.json <<'EOF'
{ "registry-mirrors": ["https://packages.vulnes.is"] }
EOF

# 2. Authenticate: org UUID as username, API key as password
docker login packages.vulnes.is

# 3. Restart the daemon, then pull as normal, manifests and digests
#    pass untouched so signatures verify; blocked tags fail at pull
sudo systemctl restart docker
docker pull nginx:1.25`,
    },
    {
        id: 'debian',
        lang: 'bash',
        automated: false,
        description: 'Package Firewall add-on. Gate mode: Release/InRelease signatures pass untouched; blocked packages fail at download with a policy status. Manual config, requires root.',
        code: `# 1. Add the firewall as an APT source (requires root)
echo 'deb https://packages.vulnes.is/debian stable main' | \\
  sudo tee /etc/apt/sources.list.d/vulnetix.list

# 2. Credentials in auth.conf.d: must be mode 600
sudo tee /etc/apt/auth.conf.d/vulnetix.conf <<'EOF'
machine packages.vulnes.is
login YOUR_ORG_UUID
password YOUR_API_KEY
EOF
sudo chmod 600 /etc/apt/auth.conf.d/vulnetix.conf

# 3. Install as normal: Release signatures pass untouched; blocked
#    packages fail at download with a policy status
sudo apt update
sudo apt install <package>`,
    },
    {
        id: 'rpm',
        lang: 'bash',
        automated: false,
        description: 'Package Firewall add-on. Gate mode: repomd.xml signatures pass untouched; blocked packages fail at download. Manual config, requires root.',
        code: `# 1. Add the firewall repo (requires root)
sudo tee /etc/yum.repos.d/vulnetix.repo <<'EOF'
[vulnetix]
name=Vulnesis Package Firewall
baseurl=https://packages.vulnes.is/rpm/releases/$releasever/Everything/$basearch/os/
enabled=1
gpgcheck=1
username=YOUR_ORG_UUID
password=YOUR_API_KEY
EOF

# 2. Install as normal: repomd.xml signatures pass untouched; blocked
#    packages fail at download
sudo dnf install <package>`,
    },
    {
        id: 'alpine',
        lang: 'bash',
        automated: false,
        description: 'Package Firewall add-on. Gate mode: APKINDEX signatures pass untouched; blocked packages fail at download. Manual config, requires root.',
        code: `# 1. Point apk at the firewall (requires root)
sudo tee /etc/apk/repositories <<'EOF'
https://YOUR_ORG_UUID:YOUR_API_KEY@packages.vulnes.is/alpine/v3.20/main
https://YOUR_ORG_UUID:YOUR_API_KEY@packages.vulnes.is/alpine/v3.20/community
EOF

# 2. Install as normal: APKINDEX signatures pass untouched; blocked
#    packages fail at download
apk update
apk add <package>`,
    },
    {
        id: 'helm',
        lang: 'bash',
        automated: true,
        description: 'Package Firewall add-on. Filter mode: blocked chart versions are removed from the repository index. The CLI writes the repo with credentials into ~/.config/helm/repositories.yaml.',
        code: `# 1. Authenticate once: org UUID is the username, API key the password
vulnesis auth login --org-id "$VULNETIX_ORG_ID" --api-key "$VULNETIX_API_KEY"

# 2. Add the firewall repo. Writes ~/.config/helm/repositories.yaml,
#    equivalent to:
#      helm repo add vulnetix https://packages.vulnes.is/helm \\
#        --username ORG_UUID --password API_KEY --pass-credentials
vulnesis package-firewall helm

# 3. Install as normal: blocked chart versions are filtered from the
#    repo index
helm repo update
helm install myrelease vulnetix/<chart>`,
    },
    {
        id: 'chef',
        lang: 'bash',
        automated: false,
        description: 'Package Firewall add-on. Filter mode: blocked cookbook versions are removed from the universe index. Manual config for Berkshelf and knife.',
        code: `# Chef setup is manual: point Berkshelf and knife at the firewall.
# Berksfile:
#   source "https://packages.vulnes.is/chef"
# knife.rb:
#   knife[:supermarket_site] = "https://packages.vulnes.is/chef"

# Resolve as normal: blocked cookbook versions are filtered from the
# universe index
berks install
knife supermarket download <cookbook>`,
    },
    {
        id: 'terraform',
        lang: 'bash',
        automated: false,
        description: 'Package Firewall add-on. Filter mode: blocked provider versions are removed from the network mirror index. Manual config in ~/.terraformrc.',
        code: `# 1. Route provider installs through the firewall's network mirror
cat > ~/.terraformrc <<'EOF'
provider_installation {
  network_mirror {
    url = "https://packages.vulnes.is/terraform/"
  }
  direct {}
}
EOF

# 2. Credentials via env var (or a credentials block in ~/.terraformrc)
export TF_TOKEN_packages_vulnetix_com="YOUR_TOKEN"

# 3. Init as normal: blocked provider versions are filtered from the
#    mirror index
terraform init`,
    },
]
