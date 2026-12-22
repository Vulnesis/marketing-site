// Display labels for the qualifying-signal keys returned by
// /api/vdb/v2/vulnetix-kev item.reasons[] and by the KEV Watch catalogue.
// Shared so the promo embed, the research-lab article and the VDB console all
// render the same names.
//
// The list groups by evidence tier, which is what decides whether a signal can
// put a CVE on the list at all:
//
//   Tier A, a named party states the CVE is exploited. Qualifies alone.
//   Tier B, a sensor observed attacks. Qualifies with a second signal.
//   Tier C, a working exploit or detection rule exists. Never qualifies alone.
//   Tier D, a model predicts exploitation. Never qualifies; context only.
//
// reasons[] labels the evidence behind an entry; it is NOT a record of which
// rule admitted it. critical_cvss in particular never qualifies anything, so do
// not present this array as "why this CVE is listed".

export const REASON_LABELS: Record<string, string> = {
    // Tier A: direct assertions of exploitation
    vendor_exploited: 'Vendor: exploitation detected',
    zero_day_itw: '0-day exploited in the wild',
    reported_itw: 'Reported in the wild',
    demonstrated_exploit: 'Demonstrated exploit',
    known_ransomware: 'Known ransomware',

    // Tier B: sensor observations
    crowdsec_sighting: 'CrowdSec sighting',
    misp_sighting: 'MISP sighting',
    shadowserver_sighting: 'Shadowserver sighting',
    shadowserver_surge: 'Shadowserver surge',
    multi_source_sighting: 'Multiple sensor networks',

    // Tier C: weaponisation artefacts
    snort_rule: 'Snort rule',
    nuclei_template: 'Nuclei template',
    metasploit_module: 'Metasploit module',
    nse_script: 'Nmap NSE script',
    yara_rule: 'YARA rule',
    exploitdb_verified: 'Verified ExploitDB exploit',

    // Tier D: decorative, never qualifying
    critical_cvss: 'Critical CVSS',
}

// Signals that can put a CVE on the list on their own. Everything else needs
// corroboration, and critical_cvss needs the whole rest of the rule.
export const DIRECT_ASSERTION_REASONS = new Set([
    'vendor_exploited',
    'zero_day_itw',
    'reported_itw',
    'demonstrated_exploit',
    'known_ransomware',
])

// Signals that never qualify a CVE, shown for context only.
export const NON_QUALIFYING_REASONS = new Set(['critical_cvss'])

export function reasonLabel(key: string): string {
    return REASON_LABELS[key] ?? key
}
