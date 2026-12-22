// The Keleustes Sandbox sizes as the public pages show them. The sandbox Worker
// (sandbox-worker/src/pricing.ts SANDBOX_SIZES) is the source of truth and the
// console reads its live catalogue; this copy lets the pricing and feature pages
// offer a size without a network call, and pix-sandbox-sizes.test.ts keeps the
// two in step.

export type PixSandboxSize = 'small' | 'medium' | 'large'

export interface PixSandboxSizeCard {
    size: PixSandboxSize
    label: string
    priceCents: number
    vcpu: number
    memoryGib: number
    diskGb: number
    sessions: number
    agents: number
}

export const PIX_SANDBOX_SIZES: PixSandboxSizeCard[] = [
    { size: 'small', label: 'Small', priceCents: 8500, vcpu: 1, memoryGib: 4, diskGb: 20, sessions: 1, agents: 7 },
    { size: 'medium', label: 'Medium', priceCents: 18000, vcpu: 2, memoryGib: 6, diskGb: 20, sessions: 2, agents: 14 },
    { size: 'large', label: 'Large', priceCents: 35000, vcpu: 4, memoryGib: 12, diskGb: 20, sessions: 4, agents: 28 },
]

/** The lowest monthly price as "$85 a month", for a "from" line. */
export const PIX_SANDBOX_FROM_PRICE = `$${Math.min(...PIX_SANDBOX_SIZES.map(s => s.priceCents)) / 100} a month`

/** The smallest size's price, as the feature page hero and its crawler copy show it: "From $85 a month per sandbox". */
export const pixSandboxFromLine = (): string => `From ${PIX_SANDBOX_FROM_PRICE} per sandbox`

export const isPixSandboxSize = (v: unknown): v is PixSandboxSize =>
    typeof v === 'string' && PIX_SANDBOX_SIZES.some(s => s.size === v)

/**
 * The console route that buys a sandbox of a size: it signs the buyer in to the
 * sandbox service if needed and opens Stripe Checkout.
 */
export const pixSandboxCheckoutPath = (size: PixSandboxSize): string =>
    `/resolve/belai-hosts?tab=sandboxes&checkout=${size}`

/** Where a buy button sends the browser: straight to checkout, or through sign-in first. */
export const pixSandboxBuyHref = (size: PixSandboxSize, signedIn: boolean): string =>
    signedIn ? pixSandboxCheckoutPath(size) : `/resolve/login?redirect=${encodeURIComponent(pixSandboxCheckoutPath(size))}`
