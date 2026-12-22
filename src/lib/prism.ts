// Centralised PrismJS entry point.
//
// `./prism-core` is imported first so it sets the global `Prism` before any of
// the language components below (which reference that bare global) evaluate.
// All consumers must import Prism from this file rather than reaching into
// `prismjs` directly. See prism-core.ts for why the global is set manually.
import Prism from './prism-core'
import 'prismjs/components/prism-bash'
import 'prismjs/components/prism-docker'
import 'prismjs/components/prism-go'
import 'prismjs/components/prism-groovy'
import 'prismjs/components/prism-json'
import 'prismjs/components/prism-yaml'

export default Prism
