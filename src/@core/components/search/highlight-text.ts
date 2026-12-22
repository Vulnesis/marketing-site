// Marks the search term inside a result field, for v-html. The fields are API
// data (repository names, policy descriptions, issue titles) and the term is
// what the user typed, so neither is trusted: the text is split on the matches,
// every piece is HTML-escaped, and the only markup in the result is the <mark>
// this function writes. The term is matched literally, not as a regex.
import { escapeText } from '@/components/markdown-sanitize'

const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const highlightText = (text: unknown, term: string): string => {
    const source = text == null ? '' : String(text)

    if (!term) return escapeText(source)

    const regex = new RegExp(escapeRegExp(term), 'gi')
    let out = ''
    let last = 0

    for (const match of source.matchAll(regex)) {
        const at = match.index ?? 0

        out += escapeText(source.slice(last, at)) + `<mark class="search-highlight">${escapeText(match[0])}</mark>`
        last = at + match[0].length
    }

    return out + escapeText(source.slice(last))
}
