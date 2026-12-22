// The colour swatches /branding prints for press and partners. The page paints each
// swatch from its --vx-* token; `hex` and `rgb` are only the text printed under it,
// kept equal to the token values in src/styles/_brand.scss.

export interface ColorSwatch {
    name: string
    token: string
    hex: string
    rgb: string
    usage: string
    onDark?: boolean
}

export const BRAND_COLORS: ColorSwatch[] = [
    { name: 'Ink', token: '--vx-ink', hex: '#05080D', rgb: '5, 8, 13', usage: 'Primary background, body text on light surfaces' },
    { name: 'Canary Gold', token: '--vx-mint', hex: '#FFC400', rgb: '255, 196, 0', usage: 'Primary brand accent, highlights, primary buttons (with Ink text)' },
    { name: 'Gold Text', token: '--vx-mint-strong', hex: '#8A5300', rgb: '138, 83, 0', usage: 'Links and interactive text on light surfaces' },
    { name: 'Canvas', token: '--vx-cream', hex: '#F4F6F9', rgb: '244, 246, 249', usage: 'Light canvas, card backgrounds' },
    { name: 'Pale Gold', token: '--vx-sand', hex: '#FFE08A', rgb: '255, 224, 138', usage: 'Warm highlight on dark, secondary buttons (with Ink text)' },
    { name: 'Cyan', token: '--vx-cyan', hex: '#11D9F2', rgb: '17, 217, 242', usage: 'Secondary accent, links on dark surfaces' },
    { name: 'Violet', token: '--vx-violet', hex: '#9D7CFF', rgb: '157, 124, 255', usage: 'Tertiary accent, AI and agent surfaces' },
    { name: 'Amber', token: '--vx-sand-amber', hex: '#FF8A00', rgb: '255, 138, 0', usage: 'Warnings, high-severity indicators' },
    { name: 'Bone', token: '--vx-bone', hex: '#E6EBF2', rgb: '230, 235, 242', usage: 'Body text on dark surfaces', onDark: true },
    { name: 'Red', token: '--vx-coral', hex: '#FF6B73', rgb: '255, 107, 115', usage: 'Critical-only indicators, destructive actions' },
    { name: 'Green', token: '--vx-mint-light', hex: '#2BE39B', rgb: '43, 227, 155', usage: 'Success states, positive signal indicators' },
]
