// Finds e-mail addresses in a text. The rule is the one of the Go package
// internal/emailtext in the product's services: change both.
const AT = `(?:@|%40|&#64;|\\s*[\\[(]\\s*(?:at|@)\\s*[\\])]\\s*)`
const DOT = `(?:\\.|\\s*[\\[(]\\s*(?:dot|\\.)\\s*[\\])]\\s*)`

// The first branch takes the user part of a URL, which is no address with its host.
const ADDRESS = new RegExp(`://[^\\s/@?#%,;<>()"']*@|[a-z0-9._+\\-]+${AT}[a-z0-9\\-]+(?:${DOT}[a-z0-9\\-]+)*${DOT}[a-z]{2,}`, 'gi')

// That user part, a git remote, "name@1.2.3-rc.one" of a package, and "image@2x.png".
const NOT_ONE = new RegExp(`^://|^git${AT}|${AT}v?\\d+${DOT}\\d+|\\.(?:png|jpe?g|gif|svg|webp|ico|css|js|json)$`, 'i')

const ANY_AT = new RegExp(AT, 'gi')
const ANY_DOT = new RegExp(DOT, 'gi')

export const findAddresses = (text: string): string[] =>
    (text.match(ADDRESS) ?? []).filter(m => !NOT_ONE.test(m))

/** Puts "address-not-shown-1", "-2" and so on in the place of each different address. */
export const hideAddresses = (text: string): string => {
    const seen = new Map<string, string>()

    return text.replace(ADDRESS, m => {
        if (NOT_ONE.test(m)) return m
        const key = m.replace(ANY_AT, '@').replace(ANY_DOT, '.').toLowerCase()
        if (!seen.has(key)) seen.set(key, `address-not-shown-${seen.size + 1}`)

        return seen.get(key)!
    })
}
