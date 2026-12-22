/**
 * HMAC signature utilities for request authentication
 * Used by both client and server to ensure consistent signature generation and verification
 */

export interface SignaturePayload {
    method: string
    path: string
    headers: {
        'X-Vulnetix-KID': string
        'X-Timestamp': number
    }
    body?: string
}

/**
 * Creates the payload object for HMAC signature generation/verification
 * This must be identical on both client and server sides
 */
export const createSignaturePayload = ({
    method,
    path,
    kid,
    timestamp,
    body = null,
}: {
    method: string
    path: string
    kid: string
    timestamp: number
    body?: string | null
}): SignaturePayload => {
    // Normalize method to uppercase to handle case insensitivity
    const normalizedMethod = method.toUpperCase()

    // Determine if the method supports a body
    const supportsBody = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(normalizedMethod)

    const payload: SignaturePayload = {
        method: normalizedMethod,
        path,
        headers: {
            'X-Vulnetix-KID': kid,
            'X-Timestamp': timestamp,
        },
    }

    // If the method supports a body and a body is provided, include the body in the payload
    if (supportsBody && body) {
        payload.body = encodeToBase64(body)
    }

    return payload
}

/**
 * Converts the payload object to bytes for signature generation/verification
 */
export const payloadToBytes = (payload: SignaturePayload): Uint8Array<ArrayBuffer> => {
    const payloadString = JSON.stringify(payload)
    
    return new TextEncoder().encode(payloadString)
}

/**
 * Base64 encoding function that works in both browser and server environments
 * This replicates the client's encodeToBase64 function exactly
 */
export const encodeToBase64 = (body: string): string => {
    if (typeof Buffer !== 'undefined') {
        // Node.js environment
        return Buffer.from(body).toString('base64')
    } else {
        // Browser environment - handle Unicode characters properly
        try {
            // First encode the string as UTF-8, then base64 encode
            const utf8Bytes = new TextEncoder().encode(body)
            const binaryString = Array.from(utf8Bytes, byte => String.fromCharCode(byte)).join('')
            
            return btoa(binaryString)
        } catch (error) {
            // Fallback to original method if TextEncoder fails
            return btoa(body)
        }
    }
}

/**
 * Converts a hex signature string to Uint8Array for verification
 */
export const hexToBytes = (hexString: string): Uint8Array<ArrayBuffer> => {
    const matches = hexString.match(/.{1,2}/g)
    if (!matches) {
        throw new Error('Invalid hex string')
    }
    
    return new Uint8Array(matches.map(byte => parseInt(byte, 16)))
}

/**
 * Converts ArrayBuffer to hex string for signature storage/transmission
 */
export const bytesToHex = (buffer: ArrayBuffer): string => {
    const bytes = new Uint8Array(buffer)
    
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * Generates HMAC signature for a request
 */
export const generateHmacSignature = async ({
    method,
    path,
    kid,
    timestamp,
    body,
    secretKey,
}: {
    method: string
    path: string
    kid: string
    timestamp: number
    body?: string | null
    secretKey: string
}): Promise<{ signature: string; timestamp: number }> => {
    if (!secretKey) {
        throw new Error('Secret key is required.')
    }

    const secretKeyBytes = new TextEncoder().encode(secretKey)
    const payload = createSignaturePayload({ method, path, kid, timestamp, body })
    const payloadBytes = payloadToBytes(payload)

    const key = await crypto.subtle.importKey(
        "raw",
        secretKeyBytes,
        { name: "HMAC", hash: "SHA-512" },
        false,
        ["sign"],
    )

    const signatureBytes = await crypto.subtle.sign("HMAC", key, payloadBytes)
    const signature = bytesToHex(signatureBytes)

    return { signature, timestamp }
}

/**
 * Verifies HMAC signature for a request
 */
export const verifyHmacSignature = async ({
    method,
    path,
    kid,
    timestamp,
    body,
    secretKey,
    signature,
}: {
    method: string
    path: string
    kid: string
    timestamp: number
    body?: string | null
    secretKey: string
    signature: string
}): Promise<boolean> => {
    if (!secretKey) {
        throw new Error('Secret key is required.')
    }

    try {
        const secretKeyBytes = new TextEncoder().encode(secretKey)
        const payload = createSignaturePayload({ method, path, kid, timestamp, body })
        const payloadBytes = payloadToBytes(payload)

        const key = await crypto.subtle.importKey(
            "raw",
            secretKeyBytes,
            { name: "HMAC", hash: "SHA-512" },
            false,
            ["verify"],
        )

        const signatureBytes = hexToBytes(signature)
        
        return await crypto.subtle.verify("HMAC", key, signatureBytes, payloadBytes)
    } catch (error) {
        return false
    }
}
