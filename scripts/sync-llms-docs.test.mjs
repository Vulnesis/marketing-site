import { describe, expect, it } from 'vitest'
import { END, START, docsIndexBlock, replaceBlock } from './sync-llms-docs.mjs'

const DOCS = `# Vulnesis documentation

> Summary.

## Scanners

- [SCA](https://docs.vulnes.is/sca.md): Dependency scanning.
  - [Get started](https://docs.vulnes.is/sca.md)
  - [Reference](https://docs.vulnes.is/sca/reference/flags.md)
`

describe('docsIndexBlock', () => {
    it('drops the H1 and summary and prefixes each group', () => {
        const block = docsIndexBlock(DOCS)

        expect(block.startsWith('## Docs: Scanners\n')).toBe(true)
        expect(block).not.toContain('# Vulnesis documentation')
        expect(block).not.toContain('> Summary.')
        expect(block).toContain('  - [Reference](https://docs.vulnes.is/sca/reference/flags.md)')
    })

    it('refuses a link that is not a Markdown twin', () => {
        expect(() => docsIndexBlock(DOCS.replace('flags.md', 'flags/'))).toThrow(/not Markdown/)
    })

    it('refuses input with no sections', () => {
        expect(() => docsIndexBlock('# Nothing here\n')).toThrow(/no "## " sections/)
    })
})

describe('replaceBlock', () => {
    it('replaces only what is between the markers, and is idempotent', () => {
        const before = `# Top\n\n${START}\n\nold\n\n${END}\n\n---\n`
        const once = replaceBlock(before, '## Docs: X')

        expect(once).toBe(`# Top\n\n${START}\n\n## Docs: X\n\n${END}\n\n---\n`)
        expect(replaceBlock(once, '## Docs: X')).toBe(once)
    })

    it('fails without the markers', () => {
        expect(() => replaceBlock('# Top\n', 'x')).toThrow(/markers/)
    })
})
