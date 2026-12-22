import { computed, ref, toValue, watch } from 'vue'
import type { ComputedRef, MaybeRefOrGetter } from 'vue'

/**
 * Gravatar keys images by the SHA-256 (hex) of the trimmed, lower-cased email,
 * so we hash locally and let the CDN serve whatever the user registered, no
 * image is ever stored by us and the email never leaves the browser.
 */

/** Hashing the same address on every render is wasteful; one hash per email per page. */
const hashCache = new Map<string, string>()

export async function gravatarHash(email: string): Promise<string> {
    const normalized = email.trim().toLowerCase()
    if (!normalized) return ''

    const cached = hashCache.get(normalized)
    if (cached) return cached

    // Absent under SSR and on insecure origins; callers get the fallback avatar.
    if (typeof crypto === 'undefined' || !crypto.subtle) return ''

    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalized))
    const hex = Array.from(new Uint8Array(digest))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('')

    hashCache.set(normalized, hex)

    return hex
}

export interface GravatarOptions {
    /** Requested pixel size; Gravatar serves a square image. */
    size?: number
    /**
     * What Gravatar returns when the email has no registered image.
     * `404` lets the caller render its own fallback on the image error;
     * `mp` serves the generic "mystery person" silhouette.
     */
    fallback?: 'mp' | '404' | 'blank'
}

/**
 * Reactive Gravatar URL for an email. Returns '' until the hash resolves (and
 * whenever the email is empty), which callers treat as "render the fallback".
 */
export function useGravatarUrl(
    email: MaybeRefOrGetter<string | undefined | null>,
    options: GravatarOptions = {},
): ComputedRef<string> {
    const { size = 80, fallback = '404' } = options
    const hash = ref('')

    watch(
        () => toValue(email) || '',
        async value => {
            hash.value = await gravatarHash(value)
        },
        { immediate: true },
    )

    return computed(() =>
        hash.value
            ? `https://www.gravatar.com/avatar/${hash.value}?s=${size}&d=${fallback}`
            : '',
    )
}
