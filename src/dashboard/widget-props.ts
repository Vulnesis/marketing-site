// The contract every widget component implements.
//
// The registry owns a widget's metadata (title, icon, size, deep link); the grid
// passes it straight through so the widget can hand it to <DashboardWidget> and
// concentrate on its own data. Emits bubble reorder/hide back to the layout store.

import type { WidgetCost, WidgetSize } from './types'

export interface WidgetProps {
    id: string
    title: string
    subtitle?: string
    icon?: string
    size?: WidgetSize
    cost?: WidgetCost
    deepLink?: string
    canMoveUp?: boolean
    canMoveDown?: boolean

    /** '' = Org-wide. Otherwise the selected repo, scoping every query. */
    fullName: string
}

export interface WidgetEmits {
    (e: 'hide'): void
    (e: 'move', delta: number): void
}
