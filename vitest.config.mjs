import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

const at = p => fileURLToPath(new URL(p, import.meta.url))

export default defineConfig({
    plugins: [vue()],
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
    test: {
        environment: 'happy-dom',
        globals: true,
        setupFiles: ['./src/test/setup.ts'],
        maxWorkers: 2,
        testTimeout: 20000,
        hookTimeout: 20000,
        include: ['src/**/*.test.ts', 'site/**/*.test.ts', 'scripts/**/*.test.mjs'],
        server: { deps: { inline: ['vuetify'] } },
        css: { modules: { classNameStrategy: 'stable' } },
    },
})
