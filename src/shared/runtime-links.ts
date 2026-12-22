// The two runtime pages and the redirects that keep old links working
// (.repo/runtime-sensor.md, .repo/runtime-findings.md).
//
// The sensor page was /resolve/runtime and the runtime findings page was
// /resolve/compute. The findings page took /resolve/runtime and the sensor page
// moved to /resolve/sensor, so one old path now names the other page. The two
// pages share no address-bar key: a sensor link always carried `lens` or
// `open`, which the findings page never reads, so such a link goes on to the
// sensor page with its query and hash. A bare old sensor link (a bookmark with
// no query) lands on the findings page, whose nav sits beside Sensors.
import type { LocationQuery, RouteLocationNormalized, RouteLocationRaw, Router } from 'vue-router'

export const SENSOR_PATH = '/resolve/sensor'
export const RUNTIME_FINDINGS_PATH = '/resolve/runtime'
export const LEGACY_COMPUTE_PATH = '/resolve/compute'

/** The address-bar keys only the sensor page reads (its useViewQuery defaults). */
export const SENSOR_QUERY_KEYS: readonly string[] = ['lens', 'open']

/** True when a link to /resolve/runtime was written for the sensor page. */
export const isLegacySensorQuery = (query: LocationQuery): boolean =>
    SENSOR_QUERY_KEYS.some(key => key in query)

/** Where an old sensor link goes, or null when the route is not one. */
export const legacySensorTarget = (to: Pick<RouteLocationNormalized, 'path' | 'query' | 'hash'>): RouteLocationRaw | null =>
    to.path === RUNTIME_FINDINGS_PATH && isLegacySensorQuery(to.query)
        ? { path: SENSOR_PATH, query: to.query, hash: to.hash, replace: true }
        : null

/**
 * A global guard, not the route's beforeEnter: beforeEnter is skipped when only
 * the query changes, as when an old sensor link is opened from the findings page.
 */
export const installLegacySensorRedirect = (router: Router): void => {
    router.beforeEach(to => legacySensorTarget(to) ?? true)
}
