/**
 * HMAC signature utilities for API authentication
 */

export function createSignaturePayload(method: string, path: string, timestamp: number, body?: any): string {
    const bodyString = body ? JSON.stringify(body) : ''
    
    return `${method}:${path}:${timestamp}:${bodyString}`
}

export function payloadToBytes(payload: string): Uint8Array {
    return new TextEncoder().encode(payload)
}

export async function generateHmacSignature(key: string, payload: string): Promise<string> {
    const encoder = new TextEncoder()
    const keyData = encoder.encode(key)
    const messageData = encoder.encode(payload)

    const cryptoKey = await crypto.subtle.importKey(
        'raw',
        keyData,
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign'],
    )

    const signature = await crypto.subtle.sign('HMAC', cryptoKey, messageData)

    return Array.from(new Uint8Array(signature))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('')
}

export function encodeToBase64(str: string): string {
    return btoa(str)
}
