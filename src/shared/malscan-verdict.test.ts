import { describe, expect, it } from 'vitest'
import {
    DIFFERENTIATORS,
    MALSCAN_DETECTORS,
    MALSCAN_SIGNALS,
    SIGNAL_CLASSES,
    scaleTilt,
    verdictFor,
} from './malscan-verdict'

describe('malscan verdict', () => {
    it('any one evidence signal marks the package malicious', () => {
        for (const s of MALSCAN_SIGNALS.filter(x => x.klass === 'evidence')) {
            expect(verdictFor([s.id]).malicious).toBe(true)
        }
    })

    it('a single trigger never mints a verdict', () => {
        for (const s of MALSCAN_SIGNALS.filter(x => x.klass === 'trigger')) {
            const v = verdictFor([s.id])

            expect(v.malicious).toBe(false)
            expect(v.reason).toContain('never mints a verdict alone')
        }
    })

    it('the stated combination, an encoded payload with an ownership change, is a verdict', () => {
        expect(verdictFor(['entropy', 'ownership']).malicious).toBe(true)
    })

    it('other trigger pairs are not claimed as verdicts', () => {
        const v = verdictFor(['maintainer', 'ownership'])

        expect(v.malicious).toBe(false)
        expect(v.reason).toContain('names one combination')
    })

    it('context never mints, however much of it there is', () => {
        const all = MALSCAN_SIGNALS.filter(x => x.klass === 'context').map(x => x.id)
        const v = verdictFor(all)

        expect(v.malicious).toBe(false)
        expect(v.context).toBe(3)
    })

    it('counts every class and explains evidence by name', () => {
        const v = verdictFor(['shell', 'bad-hash', 'entropy', 'plain-http'])

        expect(v).toMatchObject({ malicious: true, evidence: 2, trigger: 1, context: 1 })
        expect(v.reason).toBe('Malicious. A reverse or bind shell and an artefact hash in the known bad set are evidence, and evidence marks a package malicious on its own.')
    })

    it('starts empty', () => {
        expect(verdictFor([]).reason).toBe('No signals yet. Add one from the tray.')
    })

    it('tilts the scale with the weight', () => {
        expect(scaleTilt(verdictFor(['shell']))).toBe(-12)
        expect(scaleTilt(verdictFor(['entropy']))).toBe(-4)
        expect(scaleTilt(verdictFor([]))).toBe(6)
    })
})

describe('malscan page copy', () => {
    it('has four detectors, three classes and four differentiators', () => {
        expect(MALSCAN_DETECTORS.map(d => d.cap)).toEqual(['iocscan', 'detect', 'ioc', 'badhash'])
        expect(SIGNAL_CLASSES.map(c => c.name)).toEqual(['Evidence', 'Trigger', 'Context'])
        expect(DIFFERENTIATORS).toHaveLength(4)
    })

    it('keeps the copy free of em dashes', () => {
        const text = JSON.stringify([MALSCAN_DETECTORS, SIGNAL_CLASSES, DIFFERENTIATORS, MALSCAN_SIGNALS])

        expect(text).not.toContain('—')
    })
})
