// The admin pages whose AI administration moved into /resolve/admin-ai (.repo/admin-ai-switches.md). An old
// bookmark or a link in a ticket still opens the right section, with the rest of its query carried.
import type { LocationQuery, LocationQueryRaw } from 'vue-router'

export const ADMIN_AI_PATH = `/resolve/admin-ai`

/** Old admin page path, mapped to the admin-ai section that replaced it. */
export const ADMIN_AI_LEGACY_SECTIONS: Readonly<Record<string, string>> = {
    '/resolve/admin-decisions': `decisions`,
    '/resolve/admin-pix-commander': `commander`,
    '/resolve/admin-poc-pipeline': `poc`,
}

export const ADMIN_AI_LEGACY_PATHS: readonly string[] = Object.keys(ADMIN_AI_LEGACY_SECTIONS)

/** Where an old admin path lands: the admin-ai page on its section, the old query kept. */
export const adminAiLegacyTarget = (path: string, query: LocationQuery): { path: string; query: LocationQueryRaw } => ({
    path: ADMIN_AI_PATH,
    query: { ...query, section: ADMIN_AI_LEGACY_SECTIONS[path] ?? `switches` },
})
