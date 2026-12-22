// The rules of attaching files and images to a prompt or a session start,
// kept out of the components so they are tested on their own.
//
// A host that lists `attachments` in its features takes them. The browser
// uploads each file once by its SHA-256 (PUT /session-files/{sha}), then the
// prompt or start names it by hash: the request to the host carries
// identifiers only, and the host fetches, checks and admits the bytes itself.
// The limits are the host's (Belai factorylink); the API checks them again.

export const ATTACH_MAX = 8
export const ATTACH_IMAGE_MAX = 8 * 1024 * 1024
export const ATTACH_TEXT_MAX = 64 * 1024
export const ATTACH_TOTAL_MAX = 16 * 1024 * 1024
export const ATTACH_NAME_MAX = 255

export type AttachmentMedia = 'image/png' | 'image/jpeg' | 'text/plain'

/** What a prompt or a start carries for one file: never its bytes. */
export interface AttachmentRef {
    name: string
    mediaType: AttachmentMedia
    sha256: string
    size: number
}

/** A file read in the browser and waiting to be sent. */
export interface PendingAttachment extends AttachmentRef {
    bytes: Uint8Array
}

/** File name endings sent as plain text when the browser gives no text type. */
const TEXT_EXTENSIONS = new Set((
    'txt md markdown log json jsonl yaml yml toml ini cfg conf env csv tsv xml html htm css scss js mjs cjs jsx ts tsx vue go py rb rs java kt swift c h cc '
    + 'cpp hpp cs php sh bash zsh fish sql tf hcl diff patch lock mod sum gradle properties dockerfile makefile rego proto graphql svg'
).split(' '))

const TEXT_TYPES = new Set((
    'application/json application/xml application/x-yaml application/yaml application/toml application/x-sh application/javascript application/sql'
).split(' '))

const extension = (name: string): string => {
    const base = name.toLowerCase()
    const dot = base.lastIndexOf('.')

    return dot >= 0 ? base.slice(dot + 1) : base
}

/** The media type a file is sent as, or '' when it is not a kind a session takes. */
export const mediaTypeFor = (name: string, type: string): AttachmentMedia | '' => {
    const t = type.toLowerCase().split(';')[0]!.trim()
    const ext = extension(name)
    if (t === 'image/png' || (!t && ext === 'png')) return 'image/png'
    if (t === 'image/jpeg' || (!t && (ext === 'jpg' || ext === 'jpeg'))) return 'image/jpeg'
    if (t.startsWith('image/') && t !== 'image/svg+xml') return ''
    if (t.startsWith('text/') || TEXT_TYPES.has(t) || t === 'image/svg+xml') return 'text/plain'
    if (!t || t === 'application/octet-stream') return TEXT_EXTENSIONS.has(ext) ? 'text/plain' : ''

    return ''
}

/** A file name the host takes: no path, no control characters, at most 255 bytes of it. */
export const cleanName = (name: string): string => {
    // eslint-disable-next-line no-control-regex
    const n = name.replace(/[/\\]/g, '_').replace(/[\x00-\x1f\x7f]/g, '').trim() || 'file'

    return n.length > ATTACH_NAME_MAX ? n.slice(n.length - ATTACH_NAME_MAX) : n
}

export const sizeLabel = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KiB`

    return `${(bytes / 1024 / 1024).toFixed(1)} MiB`
}

/** Why a file of this name, type and size cannot be attached, or ''. */
export const fileError = (name: string, mediaType: AttachmentMedia | '', size: number): string => {
    if (!mediaType) return `${name}: only PNG and JPEG images and text files can be attached`
    if (size <= 0) return `${name} is empty`
    if (mediaType === 'text/plain' && size > ATTACH_TEXT_MAX) return `${name} is ${sizeLabel(size)}; a text file is at most 64 KiB`
    if (mediaType !== 'text/plain' && size > ATTACH_IMAGE_MAX) return `${name} is ${sizeLabel(size)}; an image is at most 8 MiB`

    return ''
}

/** Why `next` cannot join `list`, or ''. */
export const addError = (list: AttachmentRef[], next: AttachmentRef): string => {
    if (list.some(a => a.sha256 === next.sha256)) return `${next.name} is already attached`
    if (list.length >= ATTACH_MAX) return `At most ${ATTACH_MAX} attachments`
    if (list.reduce((n, a) => n + a.size, 0) + next.size > ATTACH_TOTAL_MAX) return 'Attachments total at most 16 MiB'

    return ''
}

/** Whether bytes are UTF-8 text with no NUL, as the host requires of a text file. */
export const isText = (bytes: Uint8Array): boolean => {
    if (bytes.includes(0)) return false
    try {
        new TextDecoder('utf-8', { fatal: true }).decode(bytes)

        return true
    } catch {
        return false
    }
}

export const sha256Hex = async (bytes: Uint8Array): Promise<string> => {
    const digest = await crypto.subtle.digest('SHA-256', bytes as unknown as BufferSource)

    return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('')
}

/** Read a picked, dropped or pasted file into a pending attachment, or say why it cannot be attached. */
export const readAttachment = async (file: Pick<File, 'name' | 'type' | 'size' | 'arrayBuffer'>): Promise<{ attachment?: PendingAttachment; error?: string }> => {
    const name = cleanName(file.name || 'pasted')
    const mediaType = mediaTypeFor(name, file.type)
    const early = fileError(name, mediaType, file.size)
    if (early || !mediaType) return { error: early }
    const bytes = new Uint8Array(await file.arrayBuffer())
    if (mediaType === 'text/plain' && !isText(bytes)) return { error: `${name} is not UTF-8 text` }

    return { attachment: { name, mediaType, size: bytes.length, sha256: await sha256Hex(bytes), bytes } }
}

/** The identifiers a request carries for a list of pending attachments. */
export const refsOf = (list: AttachmentRef[]): AttachmentRef[] => list.map(({ name, mediaType, sha256, size }) => ({ name, mediaType, sha256, size }))

/** What the transcript records of one attachment the host admitted (Belai attachmentMarkers). */
export interface AttachmentMarker {
    name: string
    image: boolean
    bytes: number
}

/** The attachments a user entry's meta lists; anything malformed is left out. */
export const markersOf = (meta: Record<string, unknown> | null | undefined): AttachmentMarker[] => {
    const raw = meta?.attachments
    if (!Array.isArray(raw)) return []

    return raw.flatMap(m => {
        if (!m || typeof m !== 'object') return []
        const r = m as Record<string, unknown>
        if (typeof r.name !== 'string' || !r.name) return []

        return [{ name: r.name, image: r.kind === 'image', bytes: typeof r.bytes === 'number' ? r.bytes : 0 }]
    })
}
