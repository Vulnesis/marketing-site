import type { Finding } from '@/composables/useScannerResults'

export type AttackCapability =
    | 'SQLI'
    | 'CMD_INJECTION'
    | 'CODE_INJECTION'
    | 'RCE'
    | 'SSRF'
    | 'CSRF'
    | 'ATTACKER_PROXY'
    | 'AUTH_BYPASS'
    | 'HARDCODED_SECRETS'
    | 'SECRETS_EXPOSURE'
    | 'DESERIALIZATION'
    | 'XSS'
    | 'PATH_TRAVERSAL'
    | 'DATA_EXFIL'
    | 'MEMORY_CORRUPTION'
    | 'PRIVILEGE_ESCALATION'
    | 'DLL_INJECTION'
    | 'LATERAL_MOVEMENT'
    | 'MALICIOUS_PACKAGE'

export type CvssAttackVector = 'NETWORK' | 'ADJACENT_NETWORK' | 'LOCAL' | 'PHYSICAL'
export type CvssPrivilegesRequired = 'NONE' | 'LOW' | 'HIGH'
export type CvssUserInteraction = 'NONE' | 'REQUIRED'
export type CvssScope = 'UNCHANGED' | 'CHANGED'
export type CvssImpact = 'NONE' | 'LOW' | 'HIGH'

export interface CvssMetrics {
    version: string
    attackVector: CvssAttackVector
    privilegesRequired: CvssPrivilegesRequired
    userInteraction: CvssUserInteraction
    scope: CvssScope
    confidentialityImpact: CvssImpact
    integrityImpact: CvssImpact
    availabilityImpact: CvssImpact
    baseScore: number
}


// The blueprint schema that used to live here is gone. Attack paths are now
// org-owned database records (saas/prisma/models/threat-model.prisma), shared
// with risk prioritization, and the six YAML blueprints were seeded into them by
// migration 20260728000002. See composables/useAttackPaths.ts for the shapes
// that replaced Blueprint / BlueprintStage / EvidenceRule.
