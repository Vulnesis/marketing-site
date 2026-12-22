// Sets the Open Graph, Twitter card and canonical tags for a marketing page while it is
// mounted, and puts the shell's values back when it unmounts. SeoPageLayout already sets
// the title, description and keywords; the crawler copy in src/ssr/pages.ts carries the
// same values for bots. Each page passes its own constants from its shared module.
import { onBeforeUnmount, onMounted } from 'vue'

export interface MarketingHead {

    /** The window title; " | Vulnesis" is appended. */
    title: string
    description: string

    /** The page path, joined to `origin` for the canonical and og:url. */
    path: string
    origin: string
    image: string
}

type Undo = () => void

const setMeta = (attr: `name` | `property`, key: string, content: string, undo: Undo[]): void => {
    let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
    const created = !el
    const before = el?.getAttribute(`content`) ?? null

    if (!el) {
        el = document.createElement(`meta`)
        el.setAttribute(attr, key)
        document.head.appendChild(el)
    }

    el.setAttribute(`content`, content)

    const node = el

    undo.push(() => {
        if (created) node.remove()
        else if (before !== null) node.setAttribute(`content`, before)
    })
}

const setCanonical = (href: string, undo: Undo[]): void => {
    let el = document.head.querySelector<HTMLLinkElement>(`link[rel="canonical"]`)
    const created = !el
    const before = el?.getAttribute(`href`) ?? null

    if (!el) {
        el = document.createElement(`link`)
        el.setAttribute(`rel`, `canonical`)
        document.head.appendChild(el)
    }

    el.setAttribute(`href`, href)

    const node = el

    undo.push(() => {
        if (created) node.remove()
        else if (before !== null) node.setAttribute(`href`, before)
    })
}

export const useMarketingHead = (head: MarketingHead): void => {
    const undo: Undo[] = []

    onMounted(() => {
        const url = `${head.origin}${head.path}`
        const title = `${head.title} | Vulnesis`

        setCanonical(url, undo)
        setMeta(`property`, `og:type`, `website`, undo)
        setMeta(`property`, `og:url`, url, undo)
        setMeta(`property`, `og:title`, title, undo)
        setMeta(`property`, `og:description`, head.description, undo)
        setMeta(`property`, `og:image`, head.image, undo)
        setMeta(`name`, `twitter:card`, `summary_large_image`, undo)
        setMeta(`name`, `twitter:title`, title, undo)
        setMeta(`name`, `twitter:description`, head.description, undo)
        setMeta(`name`, `twitter:image`, head.image, undo)
    })

    onBeforeUnmount(() => {
        while (undo.length) undo.pop()?.()
    })
}
