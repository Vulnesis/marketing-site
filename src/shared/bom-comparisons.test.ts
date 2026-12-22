import { describe, expect, it } from 'vitest'
import {
    BOM_DIMENSIONS,
    BOM_GROUPS,
    BOM_VENDORS,
    BOM_VERDICT_LABEL,
    type BomCell,
    type BomVendor,
    type BomVerdict,
} from './bom-comparisons'

const VERDICTS: BomVerdict[] = ['yes', 'partial', 'no']

const isNonEmptyString = (value: unknown): boolean => typeof value === 'string' && value.trim().length > 0

// A source is cited either as an absolute https URL or as an anchor to a
// section on the comparison page itself (the PAN questionnaire answers).
const isSourceUrl = (value: unknown): boolean => {
    if (typeof value !== 'string') return false
    if (/^#[\w-]+$/.test(value)) return true
    try {
        return new URL(value).protocol === 'https:'
    } catch {
        return false
    }
}

const assertCell =(cell: BomCell, context: string): void => {
    expect(VERDICTS, `${context}: verdict must be one of yes/partial/no`).toContain(cell.v)
    expect(cell.note, `${context}: note must be a non-empty string`).toSatisfy(isNonEmptyString)
}

describe('BOM_GROUPS', () => {
    it('has ids exactly sbom, cbom, aibom with non-empty label and blurb', () => {
        expect(BOM_GROUPS.map(g => g.id)).toEqual(['sbom', 'cbom', 'aibom'])

        for (const group of BOM_GROUPS) {
            expect(group.label, `group ${group.id}`).toSatisfy(isNonEmptyString)
            expect(group.blurb, `group ${group.id}`).toSatisfy(isNonEmptyString)
        }
    })
})

describe('BOM_VENDORS', () => {
    it('has ids exactly pan, gitlab, snyk with all required fields non-empty', () => {
        expect(BOM_VENDORS.map(v => v.id)).toEqual(['pan', 'gitlab', 'snyk'])

        for (const vendor of BOM_VENDORS) {
            const context = `vendor ${vendor.id}`

            expect(vendor.name, `${context}: name`).toSatisfy(isNonEmptyString)
            expect(vendor.product, `${context}: product`).toSatisfy(isNonEmptyString)
            expect(vendor.shortName, `${context}: shortName`).toSatisfy(isNonEmptyString)
            expect(vendor.positioning, `${context}: positioning`).toSatisfy(isNonEmptyString)
            expect(vendor.evidenceBasis, `${context}: evidenceBasis`).toSatisfy(isNonEmptyString)
            expect(vendor.verdict, `${context}: verdict`).toSatisfy(isNonEmptyString)

            expect(vendor.strengths.length, `${context}: strengths must not be empty`).toBeGreaterThan(0)
            vendor.strengths.forEach((s, i) => {
                expect(s, `${context}: strengths[${i}]`).toSatisfy(isNonEmptyString)
            })

            expect(vendor.gaps.length, `${context}: gaps must not be empty`).toBeGreaterThan(0)
            vendor.gaps.forEach((g, i) => {
                expect(g, `${context}: gaps[${i}]`).toSatisfy(isNonEmptyString)
            })

            expect(vendor.writeup.length, `${context}: writeup must not be empty`).toBeGreaterThan(0)
            vendor.writeup.forEach((section, i) => {
                expect(section.heading, `${context}: writeup[${i}].heading`).toSatisfy(isNonEmptyString)
                expect(section.body.length, `${context}: writeup[${i}].body must not be empty`).toBeGreaterThan(0)
                section.body.forEach((paragraph, j) => {
                    expect(paragraph, `${context}: writeup[${i}].body[${j}]`).toSatisfy(isNonEmptyString)
                })
            })

            expect(vendor.cells, `${context}: cells must be present`).toBeTruthy()
            expect(vendor.sources.length, `${context}: sources must not be empty`).toBeGreaterThan(0)
            vendor.sources.forEach((source, i) => {
                expect(source.label, `${context}: sources[${i}].label`).toSatisfy(isNonEmptyString)
                expect(source.url, `${context}: sources[${i}].url`).toSatisfy(isSourceUrl)
            })
        }
    })
})

describe('BOM_DIMENSIONS', () => {
    it('has unique keys, valid groups, non-empty label/why, and valid vulnetix cells', () => {
        const keys = BOM_DIMENSIONS.map(d => d.key)
        const uniqueKeys = new Set(keys)

        expect(uniqueKeys.size, 'dimension keys must be unique').toBe(keys.length)

        const groupIds = BOM_GROUPS.map(g => g.id)

        for (const dimension of BOM_DIMENSIONS) {
            const context = `dimension ${dimension.key}`

            expect(groupIds, `${context}: group must be a known BOM group`).toContain(dimension.group)
            expect(dimension.label, `${context}: label`).toSatisfy(isNonEmptyString)
            expect(dimension.why, `${context}: why`).toSatisfy(isNonEmptyString)
            assertCell(dimension.vulnetix, `${context}: vulnetix`)
        }
    })
})

describe('vendor cells and verdict labels', () => {
    it('has exactly the dimension keys in every vendor cells map', () => {
        const dimensionKeys = BOM_DIMENSIONS.map(d => d.key).sort()

        for (const vendor of BOM_VENDORS) {
            const vendorKeys = Object.keys(vendor.cells).sort()
            expect(vendorKeys, `vendor ${vendor.id}: cells keys must match dimension keys`).toEqual(dimensionKeys)

            for (const [key, cell] of Object.entries(vendor.cells)) {
                assertCell(cell, `vendor ${vendor.id}: cell ${key}`)
            }
        }
    })

    it('has verdict labels exactly for yes, partial, no', () => {
        expect(Object.keys(BOM_VERDICT_LABEL).sort()).toEqual(['no', 'partial', 'yes'])

        for (const verdict of VERDICTS) {
            expect(BOM_VERDICT_LABEL[verdict], `verdict label ${verdict}`).toSatisfy(isNonEmptyString)
        }
    })
})
