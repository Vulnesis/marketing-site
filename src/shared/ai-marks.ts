// Provider and model marks: which logo a model provider or a model ID shows.
//
// The SVGs live in public/icons/ai/ (LobeHub icons, MIT; see
// .repo/ai-provider-marks.md). A provider resolves from Belai's
// provider names, the AI Firewall catalogue slugs and the free-form names an
// AIBOM or a session reports ("Google Gemini", "x-ai", "moonshotai"). A model
// resolves to its maker's mark by family (claude, gpt, gemini, llama, qwen ...);
// when the provider serving it is not the maker, the provider rides as a badge.
//
// Every lookup returns null rather than a guess, so a caller can fall back to a
// neutral glyph and never shows the wrong vendor's logo.

export const AI_MARK_BASE = '/icons/ai'

/** The neutral glyph for a custom or unrecognised provider. */
export const AI_MARK_CUSTOM = `${AI_MARK_BASE}/custom.svg`

/** Belai's provider names that have a mark, and the name each one shows. */
export const AI_PROVIDERS: Record<string, string> = {
    'anthropic': 'Anthropic',
    'openai': 'OpenAI',
    'google-gemini': 'Google Gemini',
    'openrouter': 'OpenRouter',
    'cloudflare-workers-ai': 'Workers AI',
    'cloudflare-ai-gateway': 'AI Gateway',
    'groq': 'Groq',
    'deepseek': 'DeepSeek',
    'fireworks': 'Fireworks AI',
    'mistral': 'Mistral',
    'together': 'Together AI',
    'xai': 'xAI',
    'moonshot': 'Moonshot AI',
    'minimax': 'MiniMax',
    'alibaba': 'Alibaba Cloud',
    'github-copilot': 'GitHub Copilot',
    'kiro': 'Kiro',
    'huggingface': 'Hugging Face',
    'ollama': 'Ollama',
    'llama-server': 'llama.cpp server',
}

// Other spellings of a provider, after lower-casing and turning spaces and
// underscores into hyphens.
const PROVIDER_ALIASES: Record<string, string> = {
    'claude': 'anthropic',
    'anthropic-messages': 'anthropic',
    'chatgpt': 'openai',
    'azure-openai': 'openai',
    'openai-chat': 'openai',
    'openai-responses': 'openai',
    'google': 'google-gemini',
    'gemini': 'google-gemini',
    'google-ai': 'google-gemini',
    'google-ai-studio': 'google-gemini',
    'googleai': 'google-gemini',
    'cloudflare': 'cloudflare-workers-ai',
    'workers-ai': 'cloudflare-workers-ai',
    'workersai': 'cloudflare-workers-ai',
    'ai-gateway': 'cloudflare-ai-gateway',
    'x-ai': 'xai',
    'x.ai': 'xai',
    'grok': 'xai',
    'moonshotai': 'moonshot',
    'moonshot-ai': 'moonshot',
    'kimi': 'moonshot',
    'mistralai': 'mistral',
    'mistral-ai': 'mistral',
    'fireworks-ai': 'fireworks',
    'fireworksai': 'fireworks',
    'together-ai': 'together',
    'togetherai': 'together',
    'alibaba-cloud': 'alibaba',
    'alibabacloud': 'alibaba',
    'dashscope': 'alibaba',
    'qwen': 'alibaba',
    'hugging-face': 'huggingface',
    'hf': 'huggingface',
    'copilot': 'github-copilot',
    'githubcopilot': 'github-copilot',
    'llama.cpp': 'llama-server',
    'llamacpp': 'llama-server',
    'llama-cpp': 'llama-server',
    'minimax-ai': 'minimax',
    'deepseek-ai': 'deepseek',
}

/** A model family: the pattern its IDs match, the mark it shows and the provider that makes it. */
interface ModelFamily {
    pattern: RegExp
    mark: string
    maker: string
    title: string

    /** A mark that lives outside public/icons/ai, such as the Strix mascot. */
    src?: string
}

// Order matters: the first family whose pattern matches wins. Each pattern is
// tested against the whole ID, so a routed ID like `openrouter/anthropic/claude-x`
// or `@cf/meta/llama-3` still finds its maker.
const MODEL_FAMILIES: ModelFamily[] = [
    // Vulnesis's own models: the Keleustes Sandbox allocations (pix-fast, pix-smart) and the System One decision models.
    { pattern: /^(pix|strix)(-|$)|^(clef|jev|tev)(\d*|-[a-z0-9-]+)$|^system[ -]?one$/, mark: 'pix', maker: 'vulnetix', title: 'Strix', src: '/strix.svg' },
    { pattern: /claude/, mark: 'claude', maker: 'anthropic', title: 'Claude' },
    { pattern: /(^|[/:])(gpt|o[1-9]|chatgpt|codex|davinci|text-embedding)|openai\//, mark: 'openai', maker: 'openai', title: 'OpenAI' },
    { pattern: /gemini|gemma/, mark: 'google-gemini', maker: 'google-gemini', title: 'Gemini' },
    { pattern: /grok/, mark: 'grok', maker: 'xai', title: 'Grok' },
    { pattern: /kimi|moonshot/, mark: 'kimi', maker: 'moonshot', title: 'Kimi' },
    { pattern: /qwen|qwq/, mark: 'qwen', maker: 'alibaba', title: 'Qwen' },
    { pattern: /deepseek/, mark: 'deepseek', maker: 'deepseek', title: 'DeepSeek' },
    { pattern: /mistral|mixtral|codestral|devstral|magistral|ministral|pixtral/, mark: 'mistral', maker: 'mistral', title: 'Mistral' },
    { pattern: /minimax|abab/, mark: 'minimax', maker: 'minimax', title: 'MiniMax' },
    { pattern: /llama/, mark: 'llama', maker: 'meta', title: 'Llama' },
]

const markSrc = (name: string): string => `${AI_MARK_BASE}/${name}.svg`

const normalise = (raw: string): string => raw.trim().toLowerCase().replace(/[\s_]+/g, '-')

/**
 * The Belai provider name for a free-form provider: an exact name, an alias, or a
 * name that starts with one ("Anthropic API", "openai-eu"). Null when nothing fits.
 */
export const resolveProviderSlug = (raw: string | null | undefined): string | null => {
    if (!raw) return null

    const s = normalise(raw)

    // A custom endpoint that speaks a vendor's protocol is not that vendor.
    if (s === '' || s.endsWith('-compatible')) return null
    if (AI_PROVIDERS[s]) return s
    if (PROVIDER_ALIASES[s]) return PROVIDER_ALIASES[s]

    const head = s.split(/[-/.]/)[0]

    if (AI_PROVIDERS[head]) return head
    if (PROVIDER_ALIASES[head]) return PROVIDER_ALIASES[head]

    const prefix = Object.keys(AI_PROVIDERS).find(k => s.startsWith(`${k}-`) || s.startsWith(`${k}/`))

    return prefix ?? null
}

export interface ProviderMarkInfo {

    /** The Belai provider name, or null for a provider with no mark. */
    slug: string | null

    /** The mark's public path: the provider's, or the neutral glyph. */
    src: string

    /** The name to show and to label the mark with. */
    title: string
}

// The platform's own providers: Keleustes Sandbox allocations (builtin) and System One.
const VULNETIX_PROVIDERS: Record<string, string> = { builtin: 'Strix', pix: 'Strix', strix: 'Strix', vulnetix: 'System One' }

/** The mark for a provider, falling back to the neutral glyph for a custom one. */
export const providerMark = (raw: string | null | undefined): ProviderMarkInfo => {
    const own = VULNETIX_PROVIDERS[normalise(raw ?? '')]

    if (own) return { slug: 'vulnetix', src: '/strix.svg', title: own }

    const slug = resolveProviderSlug(raw)

    if (slug) return { slug, src: markSrc(slug), title: AI_PROVIDERS[slug] }

    return { slug: null, src: AI_MARK_CUSTOM, title: (raw ?? '').trim() || 'Custom provider' }
}

export interface ModelMarkInfo {

    /** The mark the tile shows: the model maker's, else the provider's, else the neutral glyph. */
    src: string

    /** The provider mark that rides in the corner, or null when the provider made the model. */
    badge: string | null

    /** The maker's provider name, when the family is known. */
    maker: string | null

    /** The name to label the tile with: the family, or the provider. */
    title: string

    /** The provider's name, for the badge's label. */
    providerTitle: string
}

/** The family a model ID belongs to, or null. */
export const modelFamily = (model: string | null | undefined): ModelFamily | null => {
    if (!model) return null

    const s = model.toLowerCase()

    return MODEL_FAMILIES.find(f => f.pattern.test(s)) ?? null
}

/**
 * The mark for a model served by a provider. The tile shows the maker; the
 * provider shows as a badge only when it is not the maker, so Claude on Anthropic
 * has no badge and Claude on OpenRouter carries the OpenRouter mark.
 */
export const modelMark = (model: string | null | undefined, provider?: string | null): ModelMarkInfo => {
    const fam = modelFamily(model)
    const prov = provider ? providerMark(provider) : null
    const providerTitle = prov?.title ?? ''

    if (!fam) {
        return { src: prov?.src ?? AI_MARK_CUSTOM, badge: null, maker: prov?.slug ?? null, title: providerTitle || 'Model', providerTitle }
    }

    const badge = prov && prov.slug !== fam.maker ? prov.src : null

    return { src: fam.src ?? markSrc(fam.mark), badge, maker: fam.maker, title: fam.title, providerTitle }
}

// Agent clients that are one vendor's own product or SDK, so the vendor's mark
// is the client's mark. A client from a third party (Cursor, Cline, Zed, aider,
// curl) is not here and gets no mark: showing OpenAI's logo on a tool that only
// talks to OpenAI would name the wrong vendor.
const CLIENT_MARKS: Record<string, string> = {
    'claude': 'anthropic',
    'claude-code': 'anthropic',
    'claude-cli': 'anthropic',
    'claude-desktop': 'anthropic',
    'anthropic-sdk': 'anthropic',
    'anthropic-python': 'anthropic',
    'anthropic-typescript': 'anthropic',
    'codex': 'openai',
    'codex-cli': 'openai',
    'openai-python': 'openai',
    'openai-node': 'openai',
    'openai-sdk': 'openai',
    'kiro': 'kiro',
    'kiro-ide': 'kiro',
    'kiro-cli': 'kiro',
    'copilot': 'github-copilot',
    'copilot-cli': 'github-copilot',
    'github-copilot': 'github-copilot',
    'vscode-copilot': 'github-copilot',
    'gemini': 'google-gemini',
    'gemini-cli': 'google-gemini',
    'qwen-code': 'alibaba',
    'kimi-cli': 'moonshot',
}

/**
 * The provider mark slug for a known first-party client name, or null. Matches
 * on the name alone, ignoring case and a trailing version ("claude-code/2.1.4"),
 * and never guesses from a substring.
 */
export const clientMarkSlug = (raw: string | null | undefined): string | null => {
    if (!raw) return null

    const s = normalise(raw.split('/')[0])

    return CLIENT_MARKS[s] ?? null
}
