import { describe, expect, it } from 'vitest'
import {
    ATTACH_IMAGE_MAX, ATTACH_TEXT_MAX, addError, cleanName, fileError, isText, markersOf, mediaTypeFor, readAttachment, refsOf, sha256Hex, sizeLabel,
} from './belai-attachments'
import type { AttachmentRef } from './belai-attachments'

const enc = (s: string) => new TextEncoder().encode(s)
const file = (name: string, type: string, bytes: Uint8Array) => ({ name, type, size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) as ArrayBuffer })
const ref = (over: Partial<AttachmentRef> = {}): AttachmentRef => ({ name: 'a.md', mediaType: 'text/plain', sha256: 'a'.repeat(64), size: 10, ...over })

describe('what can be attached', () => {
    it('sends PNG and JPEG as they are and every text kind as text/plain', () => {
        expect(mediaTypeFor('shot.png', 'image/png')).toBe('image/png')
        expect(mediaTypeFor('shot.JPG', '')).toBe('image/jpeg')
        expect(mediaTypeFor('notes.md', 'text/markdown')).toBe('text/plain')
        expect(mediaTypeFor('data.json', 'application/json')).toBe('text/plain')
        expect(mediaTypeFor('main.go', '')).toBe('text/plain')
        expect(mediaTypeFor('Dockerfile', '')).toBe('text/plain')
        expect(mediaTypeFor('build.log', 'application/octet-stream')).toBe('text/plain')
    })

    it('refuses every other kind', () => {
        expect(mediaTypeFor('anim.gif', 'image/gif')).toBe('')
        expect(mediaTypeFor('photo.webp', 'image/webp')).toBe('')
        expect(mediaTypeFor('a.zip', 'application/zip')).toBe('')
        expect(mediaTypeFor('a.pdf', 'application/pdf')).toBe('')
        expect(mediaTypeFor('binary', '')).toBe('')
        expect(fileError('a.zip', '', 10)).toMatch(/only PNG and JPEG images and text files/)
    })

    it('holds each kind to the host cap', () => {
        expect(fileError('a.md', 'text/plain', ATTACH_TEXT_MAX)).toBe('')
        expect(fileError('a.md', 'text/plain', ATTACH_TEXT_MAX + 1)).toMatch(/at most 64 KiB/)
        expect(fileError('a.png', 'image/png', ATTACH_IMAGE_MAX)).toBe('')
        expect(fileError('a.png', 'image/png', ATTACH_IMAGE_MAX + 1)).toMatch(/at most 8 MiB/)
        expect(fileError('a.md', 'text/plain', 0)).toMatch(/is empty/)
    })

    it('makes a name the host takes', () => {
        expect(cleanName('../etc/passwd')).toBe('.._etc_passwd')
        expect(cleanName('a\\b\n.md')).toBe('a_b.md')
        expect(cleanName('')).toBe('file')
        expect(cleanName('x'.repeat(300)).length).toBe(255)
    })

    it('labels sizes', () => {
        expect(sizeLabel(512)).toBe('512 B')
        expect(sizeLabel(2048)).toBe('2.0 KiB')
        expect(sizeLabel(64 * 1024)).toBe('64 KiB')
        expect(sizeLabel(3 * 1024 * 1024)).toBe('3.0 MiB')
    })
})

describe('the list', () => {
    it('takes eight files, none twice, 16 MiB in all', () => {
        const eight = Array.from({ length: 8 }, (_, i) => ref({ sha256: String(i).repeat(64) }))

        expect(addError([], ref())).toBe('')
        expect(addError([ref()], ref())).toMatch(/already attached/)
        expect(addError(eight, ref())).toMatch(/At most 8/)
        expect(addError([ref({ sha256: 'b'.repeat(64), size: ATTACH_IMAGE_MAX }), ref({ sha256: 'c'.repeat(64), size: ATTACH_IMAGE_MAX })], ref({ size: 1 }))).toMatch(/16 MiB/)
    })

    it('sends identifiers, never bytes', () => {
        const pending = { ...ref(), bytes: enc('0123456789') }

        expect(refsOf([pending])).toEqual([ref()])
        expect(JSON.stringify(refsOf([pending]))).not.toContain('bytes')
    })
})

describe('reading a file', () => {
    it('hashes what it read', async () => {
        expect(await sha256Hex(enc('abc'))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')

        const { attachment, error } = await readAttachment(file('dir/notes.md', 'text/markdown', enc('abc')))

        expect(error).toBeUndefined()
        expect(attachment).toMatchObject({ name: 'dir_notes.md', mediaType: 'text/plain', size: 3, sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad' })
    })

    it('refuses binary called text, and a kind no session takes', async () => {
        expect(isText(enc('héllo'))).toBe(true)
        expect(isText(new Uint8Array([97, 0, 98]))).toBe(false)
        expect(isText(new Uint8Array([0xff, 0xfe]))).toBe(false)
        expect((await readAttachment(file('a.txt', 'text/plain', new Uint8Array([0xff, 0xfe])))).error).toMatch(/not UTF-8 text/)
        expect((await readAttachment(file('a.zip', 'application/zip', enc('PK')))).error).toMatch(/only PNG and JPEG/)
    })
})

describe('what the transcript shows', () => {
    it('reads the markers the host recorded and drops anything else', () => {
        expect(markersOf({ attachments: [{ name: 'shot.png', kind: 'image', media_type: 'image/png', bytes: 2048 }, { name: 'notes.md', kind: 'file', bytes: 12 }, { kind: 'file' }, 'x', null] })).toEqual([
            { name: 'shot.png', image: true, bytes: 2048 },
            { name: 'notes.md', image: false, bytes: 12 },
        ])
        expect(markersOf({ attachments: 'nope' })).toEqual([])
        expect(markersOf(null)).toEqual([])
    })
})
