// Manifest of SOC-tool integration guides for the Malscan STIX feeds
// (/integrations/stix/<slug>). Drives the Vue pages, the SSR blocks in
// src/ssr/pages.ts and the sitemap entries in src/worker.ts - mirror of the
// CI/CD pattern in src/components/ci-cd-tutorials/platforms.ts.

export type StixToolCategory = 'CTI platform' | 'SIEM' | 'SOAR' | 'Network edge' | 'Cloud'

export interface StixToolMeta {
    name: string
    slug: string
    category: StixToolCategory
    icon: string
    tagline: string
    description: string
    keywords: string
    // How the tool consumes the feeds: native STIX 2.1 ingestion, or
    // plaintext indicator lists extracted from the bundles.
    consumes: 'stix' | 'lists'
    feedFormatNote: string
    configTitle: string
    configLanguage: string
    configSnippet: string
}

export const STIX_FEED_BASE = 'https://vulnes.is/malscan-stix'

export const STIX_ECOSYSTEMS = ['generic', 'npm', 'pypi', 'go', 'cargo', 'rubygems', 'maven', 'packagist', 'nuget']

// Checksum verification - works whether the sidecar carries a bare hash or
// a `hash  filename` line.
export const STIX_VERIFY_SNIPPET = `curl -fsSLO ${STIX_FEED_BASE}/generic/dns.stix.json
REMOTE=$(curl -fsSL ${STIX_FEED_BASE}/generic/dns.stix.json.sha256 | cut -d' ' -f1)
LOCAL=$(sha256sum dns.stix.json | cut -d' ' -f1)
[ "$REMOTE" = "$LOCAL" ] && echo "verified" || echo "CHECKSUM MISMATCH: do not ingest"`

// Extract plaintext indicators from the STIX 2.1 bundles for tools that
// consume raw lists. Patterns look like [domain-name:value = 'evil.example']
// / [ipv4-addr:value = '203.0.113.7'] / [url:value = 'https://…'].
export const STIX_EXTRACT_DOMAINS = `curl -fsSL ${STIX_FEED_BASE}/generic/dns.stix.json \\
  | jq -r '.objects[] | select(.type == "indicator") | .pattern' \\
  | grep -oP "domain-name:value = '\\K[^']+" | sort -u > vulnetix-domains.txt`

export const STIX_EXTRACT_IPS = `curl -fsSL ${STIX_FEED_BASE}/generic/dns.stix.json \\
  | jq -r '.objects[] | select(.type == "indicator") | .pattern' \\
  | grep -oP "ipv4-addr:value = '\\K[^']+" | sort -u > vulnetix-ips.txt`

export const STIX_EXTRACT_URLS = `curl -fsSL ${STIX_FEED_BASE}/generic/urls.stix.json \\
  | jq -r '.objects[] | select(.type == "indicator") | .pattern' \\
  | grep -oP "url:value = '\\K[^']+" | sort -u > vulnetix-urls.txt`

export const stixTools: StixToolMeta[] = [
    {
        name: 'OpenCTI',
        slug: 'opencti',
        category: 'CTI platform',
        icon: 'mdi-graph-outline',
        tagline: 'Import the bundles straight into your knowledge graph with pycti',
        description: 'Ingest the free Vulnesis malware STIX 2.1 threat feeds into OpenCTI: poll the per-ecosystem DNS and URL indicator bundles every 15 minutes with pycti and import them as native STIX objects, relationships intact.',
        keywords: 'OpenCTI STIX feed, OpenCTI threat intelligence import, pycti import bundle, supply chain IOC feed, malicious package indicators, Vulnesis Malscan STIX, free threat feed',
        consumes: 'stix',
        feedFormatNote: 'OpenCTI speaks STIX 2.1 natively, so the bundles import as-is, indicators, labels and marking definitions included. A small scheduled importer beats a custom connector here because the feeds are plain HTTPS with a manifest.',
        configTitle: 'Scheduled importer (cron every 15 minutes)',
        configLanguage: 'python',
        configSnippet: `# pip install pycti requests
import requests
from pycti import OpenCTIApiClient

api = OpenCTIApiClient("https://opencti.example.com", "$OPENCTI_TOKEN")

for eco in ["generic", "npm", "pypi"]:          # pick your ecosystems
    for kind in ["dns", "urls"]:
        bundle = requests.get(
            f"${STIX_FEED_BASE}/{eco}/{kind}.stix.json",
            timeout=60,
        ).text
        api.stix2.import_bundle_from_json(bundle, update=True)`,
    },
    {
        name: 'MISP',
        slug: 'misp',
        category: 'CTI platform',
        icon: 'mdi-share-variant-outline',
        tagline: 'Upload the bundles through the STIX 2 import endpoint',
        description: 'Pull the free Vulnesis malware STIX 2.1 feeds into MISP: fetch the per-ecosystem DNS and URL bundles on a schedule and push them through the /events/upload_stix/2 REST endpoint, so indicators land as MISP events ready for correlation and sync.',
        keywords: 'MISP STIX 2 import, MISP threat feed, upload_stix, MISP events API, supply chain IOC, malicious package indicators, Vulnesis Malscan STIX, free threat feed',
        consumes: 'stix',
        feedFormatNote: 'MISP imports STIX 2.1 bundles through its REST API; each pull becomes a MISP event whose attributes correlate against your existing data and sync to connected instances.',
        configTitle: 'Scheduled pull + REST upload (cron every 15 minutes)',
        configLanguage: 'bash',
        configSnippet: `#!/bin/sh
# Fetch the npm DNS bundle and import it as a MISP event
curl -fsSL ${STIX_FEED_BASE}/npm/dns.stix.json -o dns.stix.json

curl -X POST "https://misp.example.com/events/upload_stix/2" \\
  -H "Authorization: $MISP_AUTH_KEY" \\
  -H "Accept: application/json" \\
  -F "file=@dns.stix.json"`,
    },
    {
        name: 'Microsoft Sentinel',
        slug: 'microsoft-sentinel',
        category: 'SIEM',
        icon: 'mdi-microsoft-azure',
        tagline: 'Push indicators through the Upload Indicators (STIX objects) API',
        description: 'Stream the free Vulnesis malware STIX 2.1 feeds into Microsoft Sentinel threat intelligence: poll the per-ecosystem DNS and URL bundles and push their indicators through the STIX-objects upload API into your workspace for analytics-rule matching.',
        keywords: 'Microsoft Sentinel threat intelligence, Sentinel upload indicators API, STIX objects upload, Sentinel TI feed, supply chain IOC, Vulnesis Malscan STIX, free threat feed',
        consumes: 'stix',
        feedFormatNote: 'Sentinel\'s upload API takes STIX objects directly. Reshape the bundle into the sourcesystem + stixobjects envelope and the indicators appear in Threat Intelligence, ready for the built-in TI-map analytics rules.',
        configTitle: 'Poll + upload (cron every 15 minutes)',
        configLanguage: 'bash',
        configSnippet: `#!/bin/sh
# Entra token with the Sentinel TI upload role on the workspace
TOKEN=$(az account get-access-token --resource https://api.ti.sentinel.azure.com --query accessToken -o tsv)

curl -fsSL ${STIX_FEED_BASE}/generic/urls.stix.json \\
  | jq '{sourcesystem: "Vulnesis Malscan", stixobjects: [.objects[] | select(.type == "indicator")]}' \\
  | curl -X POST "https://api.ti.sentinel.azure.com/workspaces/$WORKSPACE_ID/threat-intelligence-stix-objects:upload?api-version=2024-02-01-preview" \\
      -H "Authorization: Bearer $TOKEN" \\
      -H "Content-Type: application/json" \\
      --data-binary @-`,
    },
    {
        name: 'Splunk',
        slug: 'splunk',
        category: 'SIEM',
        icon: 'mdi-chart-timeline-variant',
        tagline: 'Feed Enterprise Security\'s threat-intel framework with a threatlist input',
        description: 'Ingest the free Vulnesis malware STIX 2.1 feeds into Splunk Enterprise Security: point a threatlist modular input at the per-ecosystem DNS and URL bundles so indicators land in the threat-intel framework and drive notable events.',
        keywords: 'Splunk threat intelligence, Splunk ES threatlist, STIX feed Splunk, threat intel framework, notable events, supply chain IOC, Vulnesis Malscan STIX, free threat feed',
        consumes: 'stix',
        feedFormatNote: 'Splunk ES\'s threat-intel framework downloads and parses STIX documents from a URL on an interval: one inputs.conf stanza per feed, and the indicators flow into the threatintel collections used by the correlation searches.',
        configTitle: 'inputs.conf: threat-intel download stanza',
        configLanguage: 'ini',
        configSnippet: `# $SPLUNK_HOME/etc/apps/SA-ThreatIntelligence/local/inputs.conf
[threatlist://vulnetix_malscan_dns_generic]
url = ${STIX_FEED_BASE}/generic/dns.stix.json
type = stix
description = Vulnesis Malscan malicious domains and IPs (generic, 15-min refresh)
interval = 900
disabled = false

[threatlist://vulnetix_malscan_urls_generic]
url = ${STIX_FEED_BASE}/generic/urls.stix.json
type = stix
description = Vulnesis Malscan C2 and exfil URLs (generic, 15-min refresh)
interval = 900
disabled = false`,
    },
    {
        name: 'Elastic Security',
        slug: 'elastic-security',
        category: 'SIEM',
        icon: 'mdi-magnify-scan',
        tagline: 'Poll the bundles with an httpjson input into threat.indicator fields',
        description: 'Bring the free Vulnesis malware STIX 2.1 feeds into Elastic Security: poll the per-ecosystem DNS and URL bundles with a Filebeat httpjson input, split on the STIX objects array, and map indicators for use in indicator-match detection rules.',
        keywords: 'Elastic Security threat intel, Filebeat httpjson, threat.indicator, indicator match rule, Elastic SIEM feed, supply chain IOC, Vulnesis Malscan STIX, free threat feed',
        consumes: 'stix',
        feedFormatNote: 'The httpjson input fetches the bundle on an interval and splits on objects[], one event per STIX object. Map the indicator pattern into threat.indicator.* fields (an ingest pipeline handles the pattern parse) and point your indicator-match rules at the index.',
        configTitle: 'filebeat.yml: httpjson input (15-minute interval)',
        configLanguage: 'yaml',
        configSnippet: `filebeat.inputs:
  - type: httpjson
    id: vulnetix-malscan-dns
    interval: 15m
    request.url: ${STIX_FEED_BASE}/generic/dns.stix.json
    response.split:
      target: body.objects
    processors:
      - add_fields:
          target: threat.feed
          fields:
            name: "Vulnesis Malscan"
            reference: "${STIX_FEED_BASE}/"

output.elasticsearch:
  hosts: ["https://elastic.example.com:9200"]
  index: "logs-ti_vulnetix_malscan"`,
    },
    {
        name: 'IBM QRadar',
        slug: 'qradar',
        category: 'SIEM',
        icon: 'mdi-radar',
        tagline: 'Bulk-load extracted indicators into reference sets',
        description: 'Feed the free Vulnesis Malscan threat intelligence into IBM QRadar: extract domains and IPs from the per-ecosystem STIX 2.1 bundles and bulk-load them into reference sets that your rules and searches test against.',
        keywords: 'QRadar reference set, QRadar bulk_load API, QRadar threat feed, reference data sets, supply chain IOC, Vulnesis Malscan STIX, free threat feed',
        consumes: 'lists',
        feedFormatNote: 'QRadar rules test against reference sets, so this guide extracts the indicator values from the STIX bundles with jq and pushes them through the reference_data bulk-load API. Create the sets once (ALN for domains, IP for addresses), then let cron keep them fresh.',
        configTitle: 'Extract + bulk-load (cron every 15 minutes)',
        configLanguage: 'bash',
        configSnippet: `#!/bin/sh
# Domains → reference set VulnetixMalscanDomains (type ALN)
curl -fsSL ${STIX_FEED_BASE}/generic/dns.stix.json \\
  | jq -r '.objects[] | select(.type == "indicator") | .pattern' \\
  | grep -oP "domain-name:value = '\\K[^']+" | sort -u \\
  | jq -R -s -c 'split("\\n") | map(select(length > 0))' \\
  | curl -X POST "https://qradar.example.com/api/reference_data/sets/bulk_load/VulnetixMalscanDomains" \\
      -H "SEC: $QRADAR_TOKEN" \\
      -H "Content-Type: application/json" \\
      --data-binary @-`,
    },
    {
        name: 'Cortex XSOAR',
        slug: 'cortex-xsoar',
        category: 'SOAR',
        icon: 'mdi-robot-industrial-outline',
        tagline: 'A Generic JSON Feed instance over the bundle URLs',
        description: 'Consume the free Vulnesis malware STIX 2.1 feeds in Palo Alto Cortex XSOAR: configure a JSON feed integration instance against the per-ecosystem DNS and URL bundles, extract indicators with a JMESPath query, and fan them out through your playbooks.',
        keywords: 'Cortex XSOAR feed integration, XSOAR JSON feed, JMESPath indicator extraction, SOAR threat intel, supply chain IOC, Vulnesis Malscan STIX, free threat feed',
        consumes: 'stix',
        feedFormatNote: 'XSOAR\'s generic JSON feed integration polls a URL, walks the response with JMESPath and creates indicators (no custom integration needed). One instance per bundle; playbooks take it from there.',
        configTitle: 'JSON Feed integration: instance settings',
        configLanguage: 'yaml',
        configSnippet: `# Settings → Integrations → JSON Feed → Add instance
Name:              Vulnesis Malscan DNS (generic)
URL:               ${STIX_FEED_BASE}/generic/dns.stix.json
JMESPath Extractor: objects[?type=='indicator']
Indicator Value:    pattern
Indicator Type:     Domain          # URLs feed instance → URL
Feed Fetch Interval: 15 minutes
Trust any certificate: false
# Map 'valid_from' → firstseenbysource, 'name' → title in the mapper`,
    },
    {
        name: 'Tines',
        slug: 'tines',
        category: 'SOAR',
        icon: 'mdi-transit-connection-variant',
        tagline: 'A four-action story: poll the manifest, fetch, dedupe, dispatch',
        description: 'Automate the free Vulnesis malware STIX 2.1 feeds with Tines: poll the feed manifest every 15 minutes, fetch changed bundles by checksum, deduplicate indicators, and dispatch them to your SIEM, EDR or firewall APIs downstream.',
        keywords: 'Tines threat intel story, Tines HTTP request action, feed automation, SOAR threat feed, indicator dispatch, supply chain IOC, Vulnesis Malscan STIX, free threat feed',
        consumes: 'stix',
        feedFormatNote: 'The index.json manifest carries a sha256 per feed, so compare it against the previous run and only fetch bundles that changed. Everything downstream is standard Tines: an event per indicator, deduplicated, dispatched wherever your controls live.',
        configTitle: 'Story outline (HTTP Request + Event Transform actions)',
        configLanguage: 'text',
        configSnippet: `1. HTTP Request  - GET ${STIX_FEED_BASE}/index.json
     schedule: every 15 minutes
2. Trigger       - feeds[].sha256 != previous run (per feed)
3. HTTP Request  - GET the changed feed's url (dns/urls per ecosystem)
4. Event Transform - explode .objects, keep type == "indicator",
     deduplicate on .id
5. Dispatch      - HTTP Request to your SIEM / EDR / firewall API
     (e.g. Sentinel upload, QRadar bulk_load, custom blocklist)`,
    },
    {
        name: 'Suricata',
        slug: 'suricata',
        category: 'Network edge',
        icon: 'mdi-lan-check',
        tagline: 'Datasets from the DNS feed, matched on dns.query at the wire',
        description: 'Block Vulnesis Malscan indicators at the network edge with Suricata: extract domains from the free per-ecosystem STIX 2.1 DNS feeds into a base64 string dataset and match every DNS query against it with a single rule.',
        keywords: 'Suricata dataset, dns.query dataset rule, Suricata threat feed, IDS blocklist, network IOC matching, supply chain IOC, Vulnesis Malscan STIX, free threat feed',
        consumes: 'lists',
        feedFormatNote: 'Suricata string datasets are base64-encoded, one entry per line. The refresh script handles the encoding. Reload with suricatasc dataset-add or a rule reload; the single dataset rule then checks every DNS query on the wire.',
        configTitle: 'Dataset refresh (cron) + matching rule',
        configLanguage: 'bash',
        configSnippet: `#!/bin/sh
# Refresh the dataset (string datasets are base64 per line)
curl -fsSL ${STIX_FEED_BASE}/generic/dns.stix.json \\
  | jq -r '.objects[] | select(.type == "indicator") | .pattern' \\
  | grep -oP "domain-name:value = '\\K[^']+" | sort -u \\
  | while read -r d; do printf '%s' "$d" | base64; done \\
  > /var/lib/suricata/data/vulnetix-domains.lst

# vulnetix.rules
# alert dns any any -> any any (msg:"Vulnesis Malscan malicious domain"; \\
#   dns.query; dataset:isset,vulnetix-domains,type string, \\
#   load vulnetix-domains.lst; classtype:trojan-activity; sid:9100001; rev:1;)`,
    },
    {
        name: 'pfSense / OPNsense',
        slug: 'pfsense-opnsense',
        category: 'Network edge',
        icon: 'mdi-wall-fire',
        tagline: 'Firewall aliases and DNSBL lists derived from the feeds',
        description: 'Turn the free Vulnesis malware STIX 2.1 feeds into pfSense and OPNsense blocklists: extract IPs into a URL-table alias source and domains into a DNSBL custom list, refreshed on the firewall\'s own schedule.',
        keywords: 'pfSense URL table alias, pfBlockerNG DNSBL, OPNsense alias, firewall blocklist, DNS blackhole, supply chain IOC, Vulnesis Malscan STIX, free threat feed',
        consumes: 'lists',
        feedFormatNote: 'Both firewalls consume plaintext lists: IPs via a URL-table alias (pfSense) or URL-type alias (OPNsense), domains via pfBlockerNG DNSBL or Unbound blocklists. Run the extraction on any internal host and serve the two text files over HTTP for the firewall to fetch.',
        configTitle: 'Extraction (cron) + where to point the firewall',
        configLanguage: 'bash',
        configSnippet: `#!/bin/sh
# On an internal host, refresh both lists every 15 minutes
${STIX_EXTRACT_IPS}
${STIX_EXTRACT_DOMAINS}
cp vulnetix-ips.txt vulnetix-domains.txt /var/www/html/blocklists/

# pfSense:  Firewall → Aliases → Add
#   Type "URL Table (IPs)"  →  http://intel.internal/blocklists/vulnetix-ips.txt
# pfBlockerNG → DNSBL → DNSBL Groups → Add
#   Source: http://intel.internal/blocklists/vulnetix-domains.txt
# OPNsense: Firewall → Aliases → Type "URL Table (IPs)" - same URL`,
    },
    {
        name: 'AWS GuardDuty',
        slug: 'aws-guardduty',
        category: 'Cloud',
        icon: 'mdi-aws',
        tagline: 'A threat intel set kept fresh from the extracted IP list',
        description: 'Feed AWS GuardDuty with the free Vulnesis Malscan threat intelligence: extract IPs from the per-ecosystem STIX 2.1 feeds to S3 and register the list as a GuardDuty threat intel set, so findings fire when workloads touch known campaign infrastructure.',
        keywords: 'GuardDuty threat intel set, create-threat-intel-set, GuardDuty custom threat list, AWS threat detection, S3 threat list, supply chain IOC, Vulnesis Malscan STIX, free threat feed',
        consumes: 'lists',
        feedFormatNote: 'GuardDuty threat intel sets are plaintext IP lists in S3 (TXT format). Create the set once, then a scheduled job (cron, Lambda on an EventBridge schedule, whatever you run) refreshes the object and GuardDuty picks up the change.',
        configTitle: 'Extract → S3 → threat intel set',
        configLanguage: 'bash',
        configSnippet: `#!/bin/sh
${STIX_EXTRACT_IPS}
aws s3 cp vulnetix-ips.txt s3://your-intel-bucket/vulnetix-ips.txt

# Once, to register the set:
aws guardduty create-threat-intel-set \\
  --detector-id $DETECTOR_ID \\
  --name VulnetixMalscan \\
  --format TXT \\
  --location s3://your-intel-bucket/vulnetix-ips.txt \\
  --activate

# GuardDuty refreshes from S3; just keep the object current.`,
    },
    {
        name: 'AWS WAF',
        slug: 'aws-waf',
        category: 'Cloud',
        icon: 'mdi-shield-lock-outline',
        tagline: 'An IP set your web ACLs block, updated from the feed',
        description: 'Block Vulnesis Malscan campaign infrastructure at the edge with AWS WAF: extract IPs from the free STIX 2.1 feeds and keep a WAFv2 IP set current with update-ip-set, referenced by a block rule in your web ACLs.',
        keywords: 'AWS WAF IP set, wafv2 update-ip-set, WAF blocklist automation, web ACL block rule, edge blocking, supply chain IOC, Vulnesis Malscan STIX, free threat feed',
        consumes: 'lists',
        feedFormatNote: 'WAFv2 IP sets want CIDR notation (the script suffixes /32), and update-ip-set replaces the whole set under a lock token, which makes the refresh idempotent. Reference the set from a block rule in each web ACL once.',
        configTitle: 'IP set refresh (cron every 15 minutes)',
        configLanguage: 'bash',
        configSnippet: `#!/bin/sh
${STIX_EXTRACT_IPS}

ADDRESSES=$(sed 's|$|/32|' vulnetix-ips.txt | jq -R -s -c 'split("\\n") | map(select(length > 0))')
LOCK_TOKEN=$(aws wafv2 get-ip-set --scope REGIONAL \\
  --name VulnetixMalscan --id $IP_SET_ID --query LockToken --output text)

aws wafv2 update-ip-set --scope REGIONAL \\
  --name VulnetixMalscan --id $IP_SET_ID \\
  --lock-token "$LOCK_TOKEN" \\
  --addresses "$ADDRESSES"`,
    },
]

export const getStixToolBySlug = (slug: string): StixToolMeta | undefined =>
    stixTools.find(t => t.slug === slug)

export const stixToolCategories: StixToolCategory[] = ['CTI platform', 'SIEM', 'SOAR', 'Network edge', 'Cloud']
