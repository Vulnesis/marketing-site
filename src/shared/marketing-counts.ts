// Counts the marketing pages quote, stated once.
//
// The VDB source count was typed by hand as 160, 160+ and 150+ on different
// pages, the CI/CD count as 30 and 32, the integration count as 200+ and 210+,
// and the browser extension's identifier count as 14 while it detects 31. Each
// page and its SSR twin in src/ssr/pages.ts import from here instead.
// marketing-counts.test.ts checks every pinned number against the list it
// counts and fails on a source count typed anywhere else.
//
// The pinned numbers are kept as literals, not derived, so a marketing page
// does not pull a 28 KB catalogue into its chunk for one number (the same
// pattern as DOCUMENTED_TOOL_COUNT in integrations-page.ts).

import { packageFirewallEcosystems } from './package-firewall-config'

/**
 * Sources in the public VDB sources listing, the sum of the category counts on
 * https://docs.vulnes.is/vdb-api/sources/overview/ (platform-docs
 * src/content/docs/vdb-api/sources/overview.md). Change both together.
 */
export const VDB_SOURCE_COUNT = 157

/**
 * The source count as pages show it: rounded down to a multiple of 50, so a
 * source added or retired does not make the copy wrong. 157 shows as "150+".
 */
export const VDB_SOURCES = `${Math.floor(VDB_SOURCE_COUNT / 50) * 50}+`

/** CI/CD platforms with a tutorial under /integrations, `platforms.length` in components/ci-cd-tutorials/platforms.ts. */
export const CICD_PLATFORM_COUNT = 30

/** Distinct security tools in the integrations catalogue, unique names across TOOL_CATEGORIES in tool-categories.ts. */
export const INTEGRATION_TOOL_COUNT = 220

/**
 * Identifier schemes the browser extension detects on a page, the prefixes in
 * SCAN_SOURCE in browser-extension/src/shared/identifiers.ts (v0.2.1): CVE,
 * GHSA, PYSEC, RUSTSEC, GO, OSV, MAL, GSD, VVD, VAR, GCVE, EUVD, CNVD, BDU,
 * TNCVE, RHSA, ALSA, ALBA, ALAS, ELSA, SUSE-SU, OPENSUSE-SU, USN, DSA, DLA,
 * SSA, SNYK, ZDI, MSRC_CVE, ICSA and BIG-SLEEP. That repository is private, so
 * the number is pinned here; update it with the extension.
 */
export const BROWSER_ID_SCHEME_COUNT = 31

/** Registries the Package Firewall fronts, every entry in package-firewall-config.ts (pkg.go.dev API included). */
export const PACKAGE_FIREWALL_REGISTRY_COUNT = packageFirewallEcosystems.length
