// @ts-check
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'astro/config'
import vue from '@astrojs/vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import vuetify from 'vite-plugin-vuetify'
import { siteCodeSplitting } from './scripts/chunks.mjs'
import { readFileSync } from 'node:fs'
import { iconifyBundlePlugin } from './scripts/vite-iconify-plugin.js'

const at = p => fileURLToPath(new URL(p, import.meta.url))

// Vuetify's Vite plugin has to follow Vue's, which the Vue integration adds, so
// it is added by an integration listed after that one.
const vuetifyAfterVue = () => ({
    name: 'vuetify-after-vue',
    hooks: {
        'astro:config:setup': ({ updateConfig }) => {
            updateConfig({ vite: { plugins: [vuetify({ styles: { configFile: 'src/styles/variables/_vuetify.scss' } })] } })
        },
    },
})

export default defineConfig({
    // Keep in sync with public/CNAME.
    site: 'https://www.vulnes.is',

    // Astro's own files (pages, layouts, the app shell) are in site/; src/ is the
    // Vue source the pages are made of, laid out as it was in the single-page app.
    srcDir: './site',

    // /pricing is pricing.html, which GitHub Pages serves at /pricing with no
    // redirect: the addresses the site has always had, without a trailing slash.
    build: { format: 'file', assets: '_astro' },
    trailingSlash: 'never',

    // Pages that moved. GitHub Pages cannot answer 301, so each old path is a
    // page that sends the browser on and names the new address as canonical.
    redirects: JSON.parse(readFileSync(new URL('./site/data/redirects.json', import.meta.url), 'utf8')),
    integrations: [vue({ appEntrypoint: '/site/app/entry' }), vuetifyAfterVue()],
    vite: {
        plugins: [
            // The build's stand-in for a browser document is only ever part of the prerender build.
            {
                name: 'prerender-dom',
                enforce: 'pre',
                resolveId(id, importer) {
                    if (id.endsWith('prerender-dom.server') && this.environment?.name !== 'client') return at('./site/app/prerender-dom.ts')
                },
            },
            iconifyBundlePlugin(),
            Components({ dirs: ['src/@core/components'], dts: false }),
            AutoImport({ imports: ['vue', 'vue-router', '@vueuse/core', '@vueuse/math', 'pinia'], vueTemplate: true, dts: false }),
        ],
        define: {
            'process.env': {},
        },
        resolve: {
            alias: {
                '@': at('./src'),
                '@shared': at('./src/shared'),
                '@core': at('./src/@core'),
                '@layouts': at('./src/@layouts'),
                '@images': at('./src/assets/images'),
                '@styles': at('./src/styles'),
                '@configured-variables': at('./src/styles/variables/_template.scss'),
                '@axios': at('./src/plugins/axios'),
                '@schemas': at('./schemas'),
            },
        },
        css: { preprocessorOptions: { scss: { api: 'modern', silenceDeprecations: ['legacy-js-api'] }, sass: { api: 'modern-compiler', silenceDeprecations: ['legacy-js-api'] } } },
        // Prerendering bundles its dependencies: Vuetify and others import CSS and
        // untranspiled files that Node cannot load on its own.
        environments: {
            prerender: { resolve: { noExternal: true } },
            ssr: { resolve: { noExternal: true } },
            client: { build: { rollupOptions: { output: { codeSplitting: siteCodeSplitting } } } },
        },
        build: { chunkSizeWarningLimit: 5000 },
    },
})
