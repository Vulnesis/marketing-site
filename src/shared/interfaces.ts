/**
 * Shared TypeScript interfaces and types
 */

// The fetch, CVSS and cost shapes are defined once, in src/types/interfaces.ts.
export type { CostAnalysisData, CvssOption, FetchResponse } from '../types/interfaces'

export interface ScannerRunInfo {
    name: string;
    category: string;
    toolName?: string;
    status: 'success' | 'failure' | 'pending' | 'running';
    lastRun?: number;
    nextRun?: number;
}

export type { MethodologyInfo } from '../lib/utils/interfaces/methodology'

// GitHub enrichment interfaces
export interface GitHubPREnrichment {
    prNumber: number;
    prTitle: string;
    prState: string;
    prMergedAt?: number;
}

export interface GitHubCommitEnrichment {
    commitSha: string;
    commitMessage: string;
    commitAuthor: string;
}

export interface GitHubGistEnrichment {
    gistId: string;
    gistDescription: string;
}

export interface ExploitDBEnrichment {
    exploitId: string;
    exploitTitle: string;
}

export interface VulnerabilityLabEnrichment {
    labId: string;
    labTitle: string;
}
