// The rule formats Vulnesis builds for Virtual Patching (block) and Countermeasures
// (detect): the name, a two letter monogram, the brand colour, the native form and
// a sample line in that syntax. The public feature pages and the console pages
// read the same registry, so a format looks the same wherever it appears.
//
// None of these formats has a bundled logo (see brand-marks.generated.ts), so each
// is drawn as a monogram on its colour, never a guessed reproduction of a mark.
// The colours are approximations of each project's own and are external brand
// colours, so they are literals here and nowhere else.
import type { DetectionRuleFeedType } from '@/composables/useDetectionRuleFeeds'

export type DefenceLane = 'block' | 'detect'

export interface DetectionFormat {
    feedType: DetectionRuleFeedType
    lane: DefenceLane
    name: string

    /** Two letters, shown on the tile. */
    mono: string

    /** Brand colour. White text on it passes 4.5:1 for every entry. */
    color: string

    /** What the file or object is called in its own tool. */
    native: string

    /** One line on how it is written for that tool. */
    summary: string

    /** A sample line. Bracketed values stand in for the exploit's own. */
    sample: string
}

export interface FormatGroup {
    key: string
    num: string
    name: string
    note: string
    feedTypes: DetectionRuleFeedType[]
}

const FORMATS: DetectionFormat[] = [
    {
        feedType: 'CLOUDFLARE_WAF', lane: 'block', name: 'Cloudflare WAF', mono: 'Cf', color: '#B85A06',
        native: 'Rules language expression',
        summary: 'One expression, ready for a custom rule.',
        sample: '(http.request.uri.path contains "[PATH]")',
    },
    {
        feedType: 'AWS_WAF', lane: 'block', name: 'AWS WAF', mono: 'Aw', color: '#C42B41',
        native: 'WAFv2 Rule object',
        summary: 'A single Rule, so it merges into your WebACL instead of replacing it.',
        sample: '{ "Name": "[CVE-ID]", "Statement": { … }, "Action": { "Block": {} } }',
    },
    {
        feedType: 'SNORT', lane: 'block', name: 'Snort', mono: 'Sn', color: '#C2255C',
        native: 'Signature',
        summary: 'Signatures for the sensors already watching your north-south traffic.',
        sample: 'alert http $EXTERNAL_NET any -> $HTTP_SERVERS any (msg:"[CVE-ID]"; sid:[SID]; rev:1;)',
    },
    {
        feedType: 'SURICATA', lane: 'block', name: 'Suricata', mono: 'Su', color: '#B9470B',
        native: 'Signature',
        summary: 'Application-layer aware rules that use the protocol parsers Suricata gives you.',
        sample: 'alert http any any -> any any (msg:"[CVE-ID]"; http.uri; content:"[PATTERN]"; sid:[SID];)',
    },
    {
        feedType: 'MODSECURITY', lane: 'block', name: 'ModSecurity', mono: 'Ms', color: '#1F5FA8',
        native: 'SecRule directive',
        summary: 'An id range that cannot shadow the OWASP Core Rule Set you already run.',
        sample: 'SecRule REQUEST_URI "@rx [PATTERN]" "id:[ID],phase:2,deny,msg:\'[CVE-ID]\'"',
    },
    {
        feedType: 'NGINX', lane: 'block', name: 'nginx', mono: 'Nx', color: '#00763A',
        native: 'Include snippet',
        summary: 'Included inside an existing server block. It never opens its own context.',
        sample: 'if ($request_uri ~* "[PATTERN]") { return 403; }',
    },
    {
        feedType: 'REGEX_L7', lane: 'block', name: 'Layer 7 regex', mono: 'Rx', color: '#3D524F',
        native: 'Pattern',
        summary: 'The underlying pattern, checked so hostile input cannot turn it into a denial of service.',
        sample: '^/[PATH]/[A-Za-z0-9_-]{1,64}$',
    },
    {
        feedType: 'SIGMA', lane: 'detect', name: 'Sigma', mono: 'Sg', color: '#5B4B9E',
        native: 'Rule your SIEM converts',
        summary: 'Every search identifier the logic names is declared, so it converts to something that actually matches.',
        sample: 'detection:\n  selection:\n    Image|endswith: "[BINARY]"\n  condition: selection',
    },
    {
        feedType: 'YARA', lane: 'detect', name: 'YARA', mono: 'Ya', color: '#26474F',
        native: 'Rule for endpoint and memory',
        summary: 'Every string the condition references is declared, because a missing one stops the whole file compiling.',
        sample: 'rule [CVE_ID] {\n  strings: $a = "[STRING]"\n  condition: $a\n}',
    },
    {
        feedType: 'STIX', lane: 'detect', name: 'STIX 2.1', mono: 'St', color: '#1A62A0',
        native: 'Bundle for your threat platform',
        summary: 'The vulnerability, the indicators and the relationships between them stay intact.',
        sample: '{ "type": "bundle",\n  "objects": [\n    vulnerability,\n    indicator,\n    relationship ] }',
    },
    {
        feedType: 'OPENIOC', lane: 'detect', name: 'OpenIOC', mono: 'Io', color: '#B3262C',
        native: 'Document for a host sweep',
        summary: 'Real artifact terms rather than free text.',
        sample: '<IndicatorItem\n  condition="contains">\n  <Context\n    search="FileItem/FileName"/>',
    },
]

const BY_TYPE = new Map<string, DetectionFormat>(FORMATS.map(f => [f.feedType, f]))

/** The format for a feed type, or null for one with no entry (the combined catalogue feed). */
export const detectionFormat = (feedType: string | null | undefined): DetectionFormat | null =>
    BY_TYPE.get(feedType ?? '') ?? null

/** Every format of one lane, in the order a request or an investigation meets them. */
export const formatsForLane = (lane: DefenceLane): DetectionFormat[] => FORMATS.filter(f => f.lane === lane)

/** The block lane in the order a request meets them: edge, sensor, web server. */
export const BLOCK_GROUPS: FormatGroup[] = [
    { key: 'edge', num: '02', name: 'Edge', note: 'Your CDN or cloud WAF.', feedTypes: ['CLOUDFLARE_WAF', 'AWS_WAF'] },
    { key: 'sensor', num: '03', name: 'Sensor', note: 'Watching network traffic.', feedTypes: ['SNORT', 'SURICATA'] },
    { key: 'server', num: '04', name: 'Web server', note: 'In front of the application.', feedTypes: ['MODSECURITY', 'NGINX', 'REGEX_L7'] },
]

/** The detect lane by the evidence each format reads. */
export const DETECT_GROUPS: FormatGroup[] = [
    { key: 'logs', num: '1', name: 'Behaviour in your logs', note: 'A process spawned or a command run.', feedTypes: ['SIGMA'] },
    { key: 'files', num: '2', name: 'Files and memory', note: 'Content on disk or resident in memory.', feedTypes: ['YARA'] },
    { key: 'infra', num: '3', name: 'Infrastructure it reaches', note: 'Hosts and addresses the exploit contacts.', feedTypes: ['STIX'] },
    { key: 'host', num: '4', name: 'Artifacts on a host', note: 'Files, keys and processes found in a sweep.', feedTypes: ['OPENIOC'] },
]

export const formatGroups = (lane: DefenceLane): FormatGroup[] => (lane === 'block' ? BLOCK_GROUPS : DETECT_GROUPS)
