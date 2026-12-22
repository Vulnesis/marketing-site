// Widget registry types for the VDB dashboard grid.
//
// The registry is data, not components: `resolve/dashboard.vue` renders whatever is
// declared here, filtered by the active mode (Org-wide vs a selected repo) and
// by the user's persisted visibility/order (see stores/dashboard-layout.ts).

import type { Component } from 'vue'

/** Which selector state a widget belongs to. */
export type WidgetMode = 'org' | 'repo' | 'both'

/**
 * Server cost of the widget's data source.
 *
 * `heavy` is load-bearing, not documentation: those widgets are forced hidden by
 * default and never auto-fetch on scroll: they render a "Compute" button
 * instead. `/packages/org-risk` and full (non-`lite`) `/findings/metrics` are the
 * two endpoints that sit behind a 25s server guard and dominate the current
 * dashboard's load; this is what keeps them off the critical path.
 */
export type WidgetCost = 'cheap' | 'medium' | 'heavy'

/** Column span out of a 12-column grid. */
export type WidgetSize = 'kpi' | 'sm' | 'md' | 'lg' | 'xl'

export type SectionId =

    // Org-wide
    | 'posture' | 'activity' | 'risk' | 'threat' | 'supply'

    // Repo-scoped
    | 'repo-identity' | 'repo-scans' | 'repo-risk' | 'repo-deps'
    | 'repo-triage' | 'repo-github' | 'repo-insights' | 'repo-artefacts'

/**
 * An optional upstream integration a widget depends on. When the integration
 * isn't wired the endpoint returns 200 with an empty payload, and the widget
 * must render an "empty" state naming the integration, never an error.
 */
export type WidgetRequires = 'github' | 'insights' | 'containers' | 'aibom' | 'cbom'

export interface WidgetDef {

    /**
     * Stable identifier. This is a PUBLIC API: it is persisted in the user's
     * localStorage layout. Never reuse an id for different content, and never
     * rename one without adding a WIDGET_ALIASES entry.
     */
    id: string
    title: string
    subtitle?: string
    icon: string
    mode: WidgetMode
    section: SectionId
    size: WidgetSize
    cost: WidgetCost
    defaultVisible: boolean

    /** Full-page view this widget summarises. `repo` is '' in org mode. */
    deepLink?: (repo: string) => string
    requires?: WidgetRequires

    /** Async so ApexCharts stays out of the entry chunk. */
    component: () => Promise<Component>

    /**
     * Extra props handed to the component, letting one generic component back
     * many registry entries (e.g. the whole KPI ribbon is one component
     * parameterised by which metric field it reads).
     */
    props?: Record<string, unknown>
}

export interface SectionDef {
    id: SectionId
    label: string
    blurb?: string
    mode: Exclude<WidgetMode, 'both'>
}
