import type { ConsoleNavItem } from './console-nav'

/**
 * The products in the site header's full-screen menu, for a signed-in visitor.
 *
 * Each product lists its overview, its settings (or rules, for a product with no
 * settings page) and one or two pages people open most. The console's own sidebar
 * holds the rest, so do not grow a product past four links. The same file is in
 * the marketing-site and website repositories: change both.
 */
export interface MobileProduct {
    key: string
    name: string
    icon: string
    links: ConsoleNavItem[]
}

export const mobileProducts: MobileProduct[] = [
    {
        key: 'resolve',
        name: 'Resolve',
        icon: 'mdi-shield-check-outline',
        links: [
            { label: 'Overview', to: '/resolve/home', icon: 'mdi-view-dashboard-outline' },
            { label: 'Findings', to: '/resolve/findings', icon: 'mdi-bug-outline' },
            { label: 'Repositories', to: '/resolve/repositories', icon: 'mdi-source-repository' },
            { label: 'Settings', to: '/resolve/settings', icon: 'mdi-cog-outline' },
        ],
    },
    {
        key: 'factory',
        name: 'Software Factory',
        icon: 'mdi-factory',
        links: [
            { label: 'Overview', to: '/resolve/factory-home', icon: 'mdi-view-dashboard-outline' },
            { label: 'Cockpit', to: '/resolve/factory', icon: 'mdi-gauge' },
            { label: 'Runs', to: '/resolve/factory-runs', icon: 'mdi-play-circle-outline' },
            { label: 'Settings', to: '/resolve/factory-settings', icon: 'mdi-cog-outline' },
        ],
    },
    {
        key: 'guardian',
        name: 'Guardian',
        icon: 'mdi-pulse',
        links: [
            { label: 'Overview', to: '/resolve/guardian/home', icon: 'mdi-view-dashboard-outline' },
            { label: 'Search', to: '/resolve/guardian', icon: 'mdi-magnify' },
            { label: 'Alert rules', to: '/resolve/guardian/rules', icon: 'mdi-bell-ring-outline' },
            { label: 'Settings', to: '/resolve/guardian/settings', icon: 'mdi-cog-outline' },
        ],
    },
    {
        key: 'packageFirewall',
        name: 'Package Firewall',
        icon: 'mdi-package-variant-closed-check',
        links: [
            { label: 'Overview', to: '/resolve/package-firewall', icon: 'mdi-view-dashboard-outline' },
            { label: 'Requests', to: '/resolve/package-firewall-requests', icon: 'mdi-format-list-bulleted' },
            { label: 'Review', to: '/resolve/package-firewall-review', icon: 'mdi-inbox-arrow-down-outline' },
            { label: 'Rules', to: '/resolve/package-firewall-rules', icon: 'mdi-shield-lock-outline' },
        ],
    },
    {
        key: 'aiFirewall',
        name: 'AI Firewall',
        icon: 'mdi-robot-outline',
        links: [
            { label: 'Overview', to: '/resolve/ai-firewall', icon: 'mdi-view-dashboard-outline' },
            { label: 'Requests', to: '/resolve/ai-firewall-requests', icon: 'mdi-format-list-bulleted' },
            { label: 'Approvals', to: '/resolve/ai-firewall-approvals', icon: 'mdi-inbox-arrow-down-outline' },
            { label: 'Model rules', to: '/resolve/ai-firewall-models', icon: 'mdi-shield-outline' },
        ],
    },
    {
        key: 'malscan',
        name: 'Malscan',
        icon: 'mdi-virus-outline',
        links: [
            { label: 'Overview', to: '/resolve/malscan', icon: 'mdi-view-dashboard-outline' },
            { label: 'Scans', to: '/resolve/malscan-scans', icon: 'mdi-radar' },
            { label: 'Exposed', to: '/resolve/malscan-exposed', icon: 'mdi-alert-outline' },
            { label: 'Settings', to: '/resolve/malscan-analysis-model', icon: 'mdi-cog-outline' },
        ],
    },
    {
        key: 'accessBroker',
        name: 'Access Broker',
        icon: 'mdi-shield-key-outline',
        links: [
            { label: 'Overview', to: '/resolve/access-broker', icon: 'mdi-view-dashboard-outline' },
            { label: 'My apps', to: '/resolve/access-broker-my-apps', icon: 'mdi-application-outline' },
            { label: 'Requests', to: '/resolve/access-broker-requests', icon: 'mdi-inbox-arrow-down-outline' },
            { label: 'Settings', to: '/resolve/access-broker-settings', icon: 'mdi-cog-outline' },
        ],
    },
    {
        key: 'community',
        name: 'Community',
        icon: 'mdi-earth',
        links: [
            { label: 'Lookup', to: '/resolve/lookup', icon: 'mdi-magnify-scan' },
            { label: 'Exploit Database', to: '/resolve/exploit-database', icon: 'mdi-bomb' },
            { label: 'KEV Watch', to: '/resolve/kev', icon: 'mdi-alert-decagram-outline' },
        ],
    },
]
