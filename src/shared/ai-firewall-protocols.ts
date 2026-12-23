// The request protocols the AI Firewall gateway speaks.
//
// One list, read by every surface that shows or chooses a protocol (the setup
// guide, the provider table, the compatible-provider form), so adding a
// protocol is a one-line change here rather than a hunt through templates.
//
// These ids are the console's own, NOT the gateway's. The gateway and the log
// API name a request surface by its wire id ('chat', 'responses', 'messages',
// 'kiro'), which is what the `wire` field on a log entry or an inventory row
// holds. The two vocabularies differ, so cross between them with
// protocolIdForWire / wireForProtocolId and print a wire with wireLabel; never
// compare one against the other or print a raw wire.

export type FirewallProtocolId = 'openai-chat' | 'openai-responses' | 'anthropic-messages' | 'kiro'

// The gateway's id for a request surface, as carried by log entries, inventory
// rows and the custom provider API's `wireApis`.
export type FirewallWireId = 'chat' | 'responses' | 'messages' | 'kiro'

export interface FirewallProtocol {
    id: FirewallProtocolId
    label: string
    // The path after the provider's base URL.
    path: string
    summary: string
    clients: string
    // Kiro is authorised by a stored sign-in, not an API key. The UI says
    // "login" for it wherever it would otherwise say "key".
    credential: 'api-key' | 'login'
}

export const FIREWALL_PROTOCOLS: FirewallProtocol[] = [
    {
        id: 'openai-chat',
        label: 'OpenAI Chat',
        path: '/v1/chat/completions',
        summary: 'Chat completions, the most widely cloned protocol.',
        clients: 'OpenAI SDKs and most OpenAI-compatible tools',
        credential: 'api-key',
    },
    {
        id: 'openai-responses',
        label: 'OpenAI Responses',
        path: '/v1/responses',
        summary: 'The newer agent-style OpenAI protocol.',
        clients: 'Codex CLI and newer OpenAI SDK code',
        credential: 'api-key',
    },
    {
        id: 'anthropic-messages',
        label: 'Anthropic Messages',
        path: '/v1/messages',
        summary: 'Anthropic\'s messages protocol.',
        clients: 'Anthropic SDKs and Claude Code',
        credential: 'api-key',
    },
    {
        id: 'kiro',
        label: 'Kiro',
        path: '/v1/generateAssistantResponse',
        summary: 'Kiro\'s own call, answered as an AWS event stream.',
        clients: 'Belai, signed in to Kiro',
        credential: 'login',
    },
]

export const protocolLabel = (id: string): string =>
    FIREWALL_PROTOCOLS.find(p => p.id === id)?.label ?? id

const WIRE_BY_PROTOCOL: Record<FirewallProtocolId, FirewallWireId> = {
    'openai-chat': 'chat',
    'openai-responses': 'responses',
    'anthropic-messages': 'messages',
    'kiro': 'kiro',
}

export const wireForProtocol = (id: FirewallProtocolId): FirewallWireId => WIRE_BY_PROTOCOL[id]

/** The protocol a wire id belongs to, or null for a wire this build does not know. */
export const protocolIdForWire = (wire: string | null | undefined): FirewallProtocolId | null =>
    (Object.keys(WIRE_BY_PROTOCOL) as FirewallProtocolId[]).find(id => WIRE_BY_PROTOCOL[id] === wire) ?? null

/**
 * What to print for a wire id. A wire this build does not know is shown as it
 * arrived rather than hidden, so a newer gateway surface reads as itself.
 */
export const wireLabel = (wire: string | null | undefined): string => {
    if (!wire) return ''
    const id = protocolIdForWire(wire)

    return id ? protocolLabel(id) : wire
}

// Which protocols a built-in provider slug speaks. A provider absent from this
// map is an OpenAI Chat provider, which is what every OpenAI-compatible host is.
const PROVIDER_PROTOCOLS: Record<string, FirewallProtocolId[]> = {
    'openai': ['openai-chat', 'openai-responses'],
    'anthropic': ['anthropic-messages'],
    'kiro': ['kiro'],
}

export const protocolsForProvider = (slug: string): FirewallProtocolId[] =>
    PROVIDER_PROTOCOLS[slug] ?? ['openai-chat']
