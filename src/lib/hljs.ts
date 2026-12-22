// The one highlight.js instance the app uses (.repo/asset-delivery.md): the
// library's "common" build (about 36 languages: bash, c, cpp, csharp, css, diff,
// go, graphql, ini/toml, java, javascript, json, kotlin, less, lua, makefile,
// markdown, perl, php, python, r, ruby, rust, scss, shell, sql, swift,
// typescript, xml/html, yaml and a few more) plus the two the advisories and
// CI snippets also carry. The full build registers every grammar (~190) and was
// a ~950 KB chunk on the pages that render Markdown.
//
// A fence in a language not registered here renders as escaped plaintext
// (markdown-sanitize.ts, belai-view.ts check getLanguage first), and
// highlightAuto picks among these languages only.

import hljs from 'highlight.js/lib/common'
import dockerfile from 'highlight.js/lib/languages/dockerfile'
import powershell from 'highlight.js/lib/languages/powershell'

hljs.registerLanguage('dockerfile', dockerfile)
hljs.registerLanguage('powershell', powershell)

export default hljs
