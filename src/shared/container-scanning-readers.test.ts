import { describe, expect, it } from 'vitest'
import {
    AGENT_FINDINGS,
    BINARY_RECOVERY,
    CONTAINER_READERS,
    JVM_SOURCES,
    POSTURE_CHECKS,
    isArchive,
    lockRuleKinds,
    postureRows,
    readerByKey,
    readerHighlight,
    readerImageLabel,
    recoveryFor,
    unclaimedMeasure,
} from './container-scanning-readers'

describe('container readers', () => {
    it('has the four vantage points outside in', () => {
        expect(CONTAINER_READERS.map(r => r.cap)).toEqual(['Outside in', 'What is declared', 'Inside the image', 'Deep inspection'])
        expect(CONTAINER_READERS.map(r => r.letter)).toEqual(['A', 'B', 'C', 'D'])
    })

    it('lights exactly the selected reader', () => {
        expect(readerHighlight('c')).toEqual({ a: 'off', b: 'off', c: 'on', d: 'off' })
    })

    it('labels the image for assistive technology', () => {
        expect(readerImageLabel('d')).toBe('One container image seen from four places. Selected: D, Deep inspection, The binaries inside.')
        expect(readerByKey('b').title).toBe('Compose, Kubernetes and Helm')
    })

    it('keeps the copy free of em dashes', () => {
        const text = JSON.stringify([CONTAINER_READERS, BINARY_RECOVERY])

        expect(text).not.toContain('—')
    })
})

describe('compiled artefact recovery', () => {
    it('covers Go, Rust and JVM with their sections', () => {
        expect(recoveryFor('Go').section).toBe('.go.buildinfo')
        expect(recoveryFor('Rust').section).toBe('.dep-v0')
        expect(isArchive('JVM')).toBe(true)
        expect(isArchive('Go')).toBe(false)
    })

    it('reads JVM coordinates in falling confidence', () => {
        expect(JVM_SOURCES.map(s => s.name)).toEqual(['pom.properties', 'MANIFEST.MF', 'the filename'])
        expect(JVM_SOURCES.map(s => s.rank)).toEqual([1, 2, 3])
    })
})

describe('binary posture', () => {
    it('marks the three checks the page scan reports for /usr/local/bin/agent', () => {
        const fired = postureRows(AGENT_FINDINGS).filter(r => r.fired).map(r => r.check)

        expect(fired).toEqual(['PIE', 'setuid', 'overlay data'])
    })

    it('never fires a check that has no finding identifier', () => {
        expect(postureRows(['']).some(r => r.fired)).toBe(false)
        expect(POSTURE_CHECKS).toHaveLength(16)
    })
})

describe('rule kind lock', () => {
    it('runs only container rule kinds, imported packs included', () => {
        expect(lockRuleKinds(['sast', 'oci', 'secrets', 'Container', 'iac'])).toEqual({
            run: ['oci', 'Container'],
            held: ['sast', 'secrets', 'iac'],
        })
    })
})

describe('per-file ownership', () => {
    it('measures unclaimed binaries from dpkg, apk and pacman', () => {
        expect(unclaimedMeasure('dpkg', 3)).toEqual({ measured: true, label: '3 unclaimed' })
        expect(unclaimedMeasure('apk', 0)).toEqual({ measured: true, label: '0 unclaimed' })
    })

    it('leaves RPM absent rather than reporting a false zero', () => {
        expect(unclaimedMeasure('rpm', 0)).toEqual({ measured: false, label: 'not measured' })
    })
})
