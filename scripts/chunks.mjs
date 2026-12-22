// How the browser bundle is split into vendor chunks, as the single-page app
// split it. The order matters for one group: Prism's language files extend a
// global that prism-core sets, so they stay in one chunk with it.
export const codeSplitting = {
                groups: [
                    {
                        name: 'vue-vendor',
                        test: /node_modules[\\/](vue|@vue|vue-router|pinia)[\\/]/,
                        priority: 100,
                    },
                    {
                        name: 'vuetify',
                        test: /node_modules[\\/]vuetify[\\/]/,
                        priority: 90,
                    },
                    // The icon bundle (src/@iconify, .repo/asset-delivery.md) and
                    // the Iconify runtime that draws it. Kept out of the entry: the
                    // entry's hash changes on every deploy, the icons rarely, so a
                    // returning visitor keeps this chunk from its cache.
                    {
                        name: 'icons',
                        test: /[\\/]src[\\/]@iconify[\\/]icons-bundle\.js$|node_modules[\\/]@iconify[\\/]vue[\\/]/,
                        priority: 85,
                    },
                    {
                        name: 'utils',
                        test: /node_modules[\\/](axios|moment)[\\/]/,
                        priority: 80,
                    },
                    {
                        name: 'crypto',
                        test: /node_modules[\\/](jose|crypto-es|scrypt-js)[\\/]/,
                        priority: 80,
                    },
                    // Keep our prism barrel (src/lib/prism*) in the SAME chunk as
                    // prismjs so prism-core.ts, which pins the global `Prism` that
                    // the language components require, evaluates before those
                    // components rather than landing in a separate, later chunk.
                    {
                        name: 'code-highlight',
                        test: /node_modules[\\/](prismjs|@wdns[\\/]vue-code-block)[\\/]|[\\/]src[\\/]lib[\\/]prism/,
                        priority: 70,
                    },
                    {
                        name: 'd3',
                        test: /node_modules[\\/]d3(-[^\\/]+)?[\\/]/,
                        priority: 60,
                        includeDependenciesRecursively: false,
                    },
                    {
                        name: 'mermaid',
                        test: /node_modules[\\/](mermaid|@mermaid-js)[\\/]/,
                        priority: 50,
                        includeDependenciesRecursively: false,
                    },
                    {
                        name: 'charts',
                        test: /node_modules[\\/](apexcharts|vue3-apexcharts|chart\.js|vue-chartjs|vue-google-charts)[\\/]/,
                        priority: 50,
                        includeDependenciesRecursively: false,
                    },
                ],
            }

// Astro keeps each island's exports as they are, which rules out the groups
// that take a library without its dependencies (d3, mermaid, the chart
// libraries). Those are left to automatic chunking: they load with the pages
// that use them either way.
export const siteCodeSplitting = { ...codeSplitting, groups: codeSplitting.groups.filter(g => g.includeDependenciesRecursively !== false) }
