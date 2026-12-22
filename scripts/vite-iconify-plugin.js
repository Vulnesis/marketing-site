import { spawn } from 'child_process'
import { join } from 'path'

// Ensure the generator only runs once per Vite process
let ranOnce = false

export function iconifyBundlePlugin() {
    return {
        name: 'iconify-bundle-generator',
        apply: 'build',
        async buildStart() {
            const isWatch = !!(this.meta && this.meta.watchMode)

            if (ranOnce) {
                if (isWatch) console.log('Skipping Iconify bundle on watch rebuild')
                else console.log('Skipping duplicate Iconify bundle generation')
                
                return
            }

            ranOnce = true

            // Always regenerate on a build: the bundle holds exactly the icons
            // src/ names (scripts/icon-usage.mjs) and the app never fetches one
            // from the Iconify API, so a bundle older than the source would ship
            // a new icon as a blank. It takes about two seconds.
            console.log('Generating Iconify bundle...')
            try {
                const scriptPath = join(process.cwd(), 'src/@iconify/build-icons.cjs')

                await new Promise((resolve, reject) => {
                    const child = spawn('node', [scriptPath], {
                        stdio: 'inherit',
                        cwd: process.cwd(),
                    })

                    child.on('close', code => {
                        if (code === 0) resolve()
                        else reject(new Error(`Iconify bundle generator exited with code ${code}`))
                    })

                    child.on('error', reject)
                })

                console.log('Iconify bundle generation completed')
            } catch (error) {
                // A stale bundle would ship missing icons as blanks: stop the build.
                throw new Error(`Iconify bundle generation failed: ${error.message}`)
            }
        },
    }
}

