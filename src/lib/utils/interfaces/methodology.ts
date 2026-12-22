export interface DecisionNode {
    type: string
    children?: Record<string, DecisionNode | string>
}

export interface MethodologyInfo {
    name: string
    description: string
    version: string
    defaultAction: string
    enums: Record<string, string[]>
    priorityMap: Record<string, string>
    decisionTree: DecisionNode
    url?: string
}
