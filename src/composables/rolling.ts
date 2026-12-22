// The `rolling` outcome of Safe Harbour is a list: every version published
// on the release day of the highest version that is not malware (pre-releases and versions
// with known vulnerabilities included: the safer rolling). On the wire it is always a JSON array. Where a
// scalar is unavoidable the strategy name `rolling` is stored, never the list;
// when a list must become a string it is joined with a comma, which no version
// contains. No Vue import, so sandbox-worker can share this module.

const WHITESPACE = /\s/
const OPERATORS = /[<>=*|]/

function check(version: string, allowComma: boolean): void {
    if (version === '') throw new Error('rolling: empty version')
    if (WHITESPACE.test(version)) throw new Error(`rolling: whitespace in version "${version}"`)
    if (OPERATORS.test(version)) throw new Error(`rolling: range operator in version "${version}"`)
    if (!allowComma && version.includes(',')) throw new Error(`rolling: comma in version "${version}"`)
}

export function encodeRolling(versions: string[]): string {
    for (const v of versions) check(v, false)

    return versions.join(',')
}

export function decodeRolling(s: string): string[] {
    const out: string[] = []
    const seen = new Set<string>()

    for (const raw of s.split(',')) {
        const v = raw.trim()
        if (v === '') continue
        check(v, true)
        if (seen.has(v)) continue
        seen.add(v)
        out.push(v)
    }

    return out
}
