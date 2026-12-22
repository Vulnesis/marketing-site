// Stable UUID fixtures for belai tests.
// Import these instead of redefining the same literals in individual test files.

export type UuidKind = 'host' | 'agent' | 'profile' | 'crew' | 'task' | 'skill' | 'repo' | 'sandbox' | 'budget' | 'avatar' | 'card' | 'dispatch' | 'launch' | 'stream' | 'document'

/** A 32-bit FNV-1a hash of the kind, as 8 hex digits: the same kind always gives the same prefix. */
const kindPrefix = (kind: UuidKind): string => {
    let h = 0x811c9dc5

    for (const ch of kind) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193)

    return (h >>> 0).toString(16).padStart(8, '0')
}

/**
 * Build a deterministic, well-formed version-4 UUID from a numeric seed and an
 * entity kind: `<kind hash>-0000-4000-8000-<seed as 12 digits>`. The same
 * (id, kind) pair always gives the same UUID, different kinds never collide, and
 * the seed stays readable in a failure message.
 */
export const makeUuid = (id: number, kind: UuidKind): string => {
    if (!Number.isInteger(id) || id < 0 || id > 0xffffffffffff) throw new RangeError(`makeUuid: seed ${id} is not a 48-bit integer`)

    return `${kindPrefix(kind)}-0000-4000-8000-${id.toString(16).padStart(12, '0')}`
}

// Specific fixtures for the most commonly shared entities.
export const ITEM_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
export const ITEM_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
export const HOST_A = '11111111-1111-4111-8111-111111111111'
export const HOST_B = '22222222-2222-4222-8222-222222222222'
export const HOST_C = '33333333-3333-4333-8333-333333333333'
export const HOST_D = '44444444-4444-4444-8444-444444444444'
export const AVATAR_A = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
export const CREW_A = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
export const CREW_B = '7d1e2f3a-4b5c-4d6e-8f70-1a2b3c4d5e6f'
export const PROFILE_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
export const PROFILE_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
export const SKILL_A = '0b6f3c1e-4d2a-4f7e-9a51-3c2b1d0e9f8a'
export const BUDGET_A = '1a2b3c4d-1111-4222-8333-444455556666'
export const AGENT_A = '9f8e7d6c-5b4a-4321-8765-0fedcba98765'
export const REPO_A = '22222222-3333-4444-8555-666677778888'
export const LAUNCH_A = '11111111-2222-4333-8444-555555555555'
export const TASK_A = '55555555-5555-4555-8555-555555555555'
export const TASK_B = '66666666-6666-4666-8666-666666666666'
export const CARD_A = '3f9a2c00-1111-4222-8333-444455556666'
export const STREAM_A = '33333333-3333-4333-8333-333333333333'
export const SANDBOX_A = 'bbbbbbbb-0000-4000-8000-000000000002'
export const DISPATCH_A = '44444444-4444-4444-8444-444444444444'
export const DRAFT_A = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
export const DOCUMENT_A = '0b6f3c1e-4d2a-4f7e-9a51-3c2b1d0e9f8a'
