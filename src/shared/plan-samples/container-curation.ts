// Sample data for the Containers lens of /resolve/safe-harbour, shown in
// the empty state and behind the Pro gate. Typed to the real wire types in
// useContainerCuration so the page's own components render it unchanged.
//
// Illustrative sample content, NOT real customer data: the account ids, ARNs,
// digests and counts are made up. Registry and image names are real so the
// sample reads like the page will.

import type {
    CcAlternative,
    CcImage,
    CcImageDetail,
    CcMigration,
    CcStats,
} from '@/composables/useContainerCuration'

const BASE = 1_761_700_000_000
const DAY = 86_400_000
const ACCT = '111122223333'
const TEA = 'https://www.vulnes.is/tea/v1'

const api: CcImage = {
    uuid: 'sample-cc-api',
    digest: 'sha256:5f1e0c7d2a9b4e8f6c3d1a0b9e8f7c6d5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d',
    ref: `${ACCT}.dkr.ecr.ap-southeast-2.amazonaws.com/payments-api:2026.10.27`,
    registry: `${ACCT}.dkr.ecr.ap-southeast-2.amazonaws.com`,
    repository: 'payments-api',
    tag: '2026.10.27',
    platform: 'linux/amd64',
    purlDistro: 'alpine-3.19',
    libc: 'musl',
    runtimeName: 'node',
    runtimeVersion: '20.11.1',
    pkgManager: 'apk',
    hasShell: true,
    nonRoot: false,
    lastScannedAt: BASE - DAY,
    origin: 'image',
    baseState: 'resolved',
    base: {
        versionId: 'sample-v-node',
        ref: 'docker.io/library/node:20.11.1-alpine3.19',
        digest: 'sha256:9a8b7c6d5e4f3a2b1c0d5f1e0c7d2a9b4e8f6c3d1a0b9e8f7c6d5a4b3c2d1e0f',
        registry: 'docker-library',
        registryName: 'Docker Official Images',
        resolution: 'layers',
        matchedLayers: 4,
        score: 46,
        vulns: { critical: 2, high: 11, medium: 17, low: 6, unknown: 1, kev: 1, total: 37 },
    },
    best: {
        ref: 'dhi.io/node:20-alpine3.21',
        digest: 'sha256:1c0d5f1e0c7d2a9b4e8f6c3d1a0b9e8f7c6d5a4b3c2d1e0f9a8b7c6d5e4f3a2b',
        versionId: 'sample-v-dhi-node',
        registry: 'dhi',
        accessModel: 'free-account',
        matchType: 'release-change',
        scoreDelta: 41,
        vulns: 0,
        kev: 0,
        sameRegistry: false,
        sameRepository: false,
    },
    recommendation: 'change-registry',
    source: {
        uuid: 'sample-src-api',
        repo: 'acme/payments-api',
        file: 'Dockerfile',
        line: 12,
        isFinal: true,
        rawRef: 'node:20.11.1-alpine3.19',
        resolvedRef: 'node:20.11.1-alpine3.19',
        unresolvedArgs: false,
    },
    sourceCount: 2,
    repos: ['acme/payments-api'],
    workloads: [
        {
            service: 'eks', resourceArn: `arn:aws:eks:ap-southeast-2:${ACCT}:cluster/prod`, resourceType: 'cluster',
            resourceName: 'prod', accountId: ACCT, region: 'ap-southeast-2', cluster: 'prod', namespace: 'payments',
            workload: 'deployment/payments-api', lastSeenAt: BASE - DAY / 4,
        },
        {
            service: 'ecr', resourceArn: `arn:aws:ecr:ap-southeast-2:${ACCT}:repository/payments-api`, resourceType: 'repository',
            resourceName: 'payments-api', accountId: ACCT, region: 'ap-southeast-2', lastSeenAt: BASE - DAY / 4,
        },
    ],
    services: ['ecr', 'eks'],
}

const worker: CcImage = {
    uuid: 'sample-cc-worker',
    digest: 'sha256:7c6d5e4f3a2b1c0d5f1e0c7d2a9b4e8f6c3d1a0b9e8f7c6d5a4b3c2d1e0f9a8b',
    ref: `${ACCT}.dkr.ecr.ap-southeast-2.amazonaws.com/report-worker:1.8.3`,
    registry: `${ACCT}.dkr.ecr.ap-southeast-2.amazonaws.com`,
    repository: 'report-worker',
    tag: '1.8.3',
    platform: 'linux/arm64',
    purlDistro: 'debian-12',
    libc: 'glibc',
    runtimeName: 'python',
    runtimeVersion: '3.12.4',
    pkgManager: 'apt',
    hasShell: true,
    nonRoot: false,
    lastScannedAt: BASE - 2 * DAY,
    origin: 'image',
    baseState: 'resolved',
    base: {
        versionId: 'sample-v-python',
        ref: 'docker.io/library/python:3.12.4-slim-bookworm',
        digest: 'sha256:2b1c0d5f1e0c7d2a9b4e8f6c3d1a0b9e8f7c6d5a4b3c2d1e0f9a8b7c6d5e4f3a',
        registry: 'docker-library',
        registryName: 'Docker Official Images',
        resolution: 'digest',
        matchedLayers: 5,
        score: 52,
        vulns: { critical: 0, high: 6, medium: 21, low: 38, unknown: 2, kev: 0, total: 67 },
    },
    best: {
        ref: 'cgr.dev/chainguard/python:latest',
        digest: 'sha256:3a2b1c0d5f1e0c7d2a9b4e8f6c3d1a0b9e8f7c6d5a4b3c2d1e0f9a8b7c6d5e4f',
        versionId: 'sample-v-cg-python',
        registry: 'chainguard',
        accessModel: 'public',
        matchType: 'libc-change',
        scoreDelta: 33,
        vulns: 0,
        kev: 0,
        sameRegistry: false,
        sameRepository: false,
    },
    recommendation: 'change-registry',
    source: {
        uuid: 'sample-src-worker', repo: 'acme/report-worker', file: 'docker/Containerfile', line: 1,
        isFinal: true, rawRef: 'python:${PY_VERSION}-slim-bookworm', resolvedRef: 'python:3.12.4-slim-bookworm',
        unresolvedArgs: false,
    },
    sourceCount: 1,
    repos: ['acme/report-worker'],
    workloads: [
        {
            service: 'lambda', resourceArn: `arn:aws:lambda:ap-southeast-2:${ACCT}:function:report-worker`,
            resourceType: 'function', resourceName: 'report-worker', accountId: ACCT, region: 'ap-southeast-2',
            lastSeenAt: BASE - DAY / 2,
        },
    ],
    services: ['lambda'],
}

const gateway: CcImage = {
    uuid: 'sample-cc-gateway',
    digest: 'sha256:0d5f1e0c7d2a9b4e8f6c3d1a0b9e8f7c6d5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c',
    ref: `${ACCT}.dkr.ecr.ap-southeast-2.amazonaws.com/edge-gateway:4.2.0`,
    registry: `${ACCT}.dkr.ecr.ap-southeast-2.amazonaws.com`,
    repository: 'edge-gateway',
    tag: '4.2.0',
    platform: 'linux/amd64',
    purlDistro: 'redhat-9',
    libc: 'glibc',
    runtimeName: '',
    runtimeVersion: '',
    pkgManager: 'microdnf',
    hasShell: true,
    nonRoot: true,
    lastScannedAt: BASE - 3 * DAY,
    origin: 'image',
    baseState: 'resolved',
    base: {
        versionId: 'sample-v-ubi',
        ref: 'registry.access.redhat.com/ubi9/ubi-minimal:9.4',
        digest: 'sha256:4f3a2b1c0d5f1e0c7d2a9b4e8f6c3d1a0b9e8f7c6d5a4b3c2d1e0f9a8b7c6d5e',
        registry: 'redhat-ubi',
        registryName: 'Red Hat UBI',
        resolution: 'from-ref',
        matchedLayers: null,
        score: 71,
        vulns: { critical: 0, high: 2, medium: 9, low: 14, unknown: 0, kev: 0, total: 25 },
    },
    best: {
        ref: 'registry.access.redhat.com/ubi9/ubi-minimal:9.6',
        digest: 'sha256:5e4f3a2b1c0d5f1e0c7d2a9b4e8f6c3d1a0b9e8f7c6d5a4b3c2d1e0f9a8b7c6d',
        versionId: 'sample-v-ubi-96',
        registry: 'redhat-ubi',
        accessModel: 'public',
        matchType: 'same-release',
        scoreDelta: 9,
        vulns: 4,
        kev: 0,
        sameRegistry: true,
        sameRepository: true,
    },
    recommendation: 'upgrade-base',
    source: null,
    sourceCount: 0,
    repos: [],
    workloads: [
        {
            service: 'ecs', resourceArn: `arn:aws:ecs:ap-southeast-2:${ACCT}:task-definition/edge-gateway:42`,
            resourceType: 'task-definition', resourceName: 'edge-gateway', accountId: ACCT, region: 'ap-southeast-2',
            lastSeenAt: BASE - DAY / 3,
        },
    ],
    services: ['ecs'],
}

const nginx: CcImage = {
    ...gateway,
    uuid: 'sample-cc-nginx',
    digest: 'sha256:6d5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d5f1e0c7d2a9b4e8f6c3d1a0b9e8f7c',
    ref: 'nginxinc/nginx-unprivileged:1.27-alpine',
    registry: 'docker.io',
    repository: 'nginxinc/nginx-unprivileged',
    tag: '1.27-alpine',
    purlDistro: 'alpine-3.21',
    libc: 'musl',
    pkgManager: 'apk',
    base: {
        versionId: 'sample-v-nginx', ref: 'docker.io/nginxinc/nginx-unprivileged:1.27-alpine',
        digest: 'sha256:6d5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d5f1e0c7d2a9b4e8f6c3d1a0b9e8f7c', registry: 'docker-library',
        registryName: 'Docker Hub', resolution: 'digest', matchedLayers: 7, score: 83,
        vulns: { critical: 0, high: 0, medium: 1, low: 2, unknown: 0, kev: 0, total: 3 },
    },
    best: null,
    recommendation: 'keep',
    source: null,
    workloads: [],
    services: [],
}

// Declared by two repositories' Dockerfiles through `vulnesis containers`; no
// SBOM recorded, so the traits are the resolved base's. The uuid is the
// server's "src-" + 32 hex of the normalised reference, stable across runs.
const golang: CcImage = {
    uuid: 'src-3f9c2a7e5b1d48c0a6e2f4b8d1c9e7a5',
    digest: '',
    ref: 'docker.io/library/golang:1.22-bookworm',
    registry: 'docker.io',
    repository: 'library/golang',
    tag: '1.22-bookworm',
    platform: 'linux/amd64',
    purlDistro: 'debian-12',
    libc: 'glibc',
    runtimeName: 'go',
    runtimeVersion: '1.22.12',
    pkgManager: 'apt',
    hasShell: true,
    nonRoot: false,
    lastScannedAt: BASE - DAY / 2,
    origin: 'dockerfile',
    baseState: 'resolved',
    base: {
        versionId: 'sample-v-golang',
        ref: 'docker.io/library/golang:1.22-bookworm',
        digest: 'sha256:e4f3a2b1c0d5f1e0c7d2a9b4e8f6c3d1a0b9e8f7c6d5a4b3c2d1e0f9a8b7c6d5',
        registry: 'docker-library',
        registryName: 'Docker Official Images',
        resolution: 'from-ref',
        matchedLayers: null,
        score: 44,
        vulns: { critical: 1, high: 9, medium: 44, low: 71, unknown: 3, kev: 0, total: 128 },
    },
    best: {
        ref: 'cgr.dev/chainguard/go:latest',
        digest: 'sha256:f5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d5f1e0c7d2a9b4e8f6c3d1a0b9e8f7c6',
        versionId: 'sample-v-cg-go',
        registry: 'chainguard',
        accessModel: 'public',
        matchType: 'distro-change',
        scoreDelta: 42,
        vulns: 0,
        kev: 0,
        sameRegistry: false,
        sameRepository: false,
    },
    recommendation: 'change-registry',
    source: null,
    sourceCount: 2,
    repos: ['acme/billing-svc', 'acme/ledger-sync'],
    workloads: [],
    services: [],
}

// Declared by a Dockerfile, in a repository we catalog, but on a tag we do not
// track, so no base and no recommendation until the SBOM is recorded.
const caddy: CcImage = {
    uuid: 'src-8d1c9e7a53f9c2a7e5b1d48c0a6e2f4b',
    digest: '',
    ref: 'docker.io/library/caddy:2.9.0-builder',
    registry: 'docker.io',
    repository: 'library/caddy',
    tag: '2.9.0-builder',
    platform: '',
    purlDistro: '',
    libc: '',
    runtimeName: '',
    runtimeVersion: '',
    pkgManager: '',
    hasShell: null,
    nonRoot: null,
    lastScannedAt: BASE - DAY / 3,
    origin: 'dockerfile',
    baseState: 'untracked',
    base: null,
    best: null,
    recommendation: 'unresolved',
    source: null,
    sourceCount: 1,
    repos: ['acme/edge-proxy'],
    workloads: [],
    services: [],
}

export const containerCurationSampleImages: CcImage[] = [api, worker, gateway, nginx, golang, caddy]

export const containerCurationSampleStats: CcStats = {
    images: 6,
    baseResolved: 5,
    recommendations: { 'change-registry': 3, 'upgrade-base': 1, keep: 1, unresolved: 1 },
    vulnsRemovable: 37 + 67 + 21,
    kevRemovable: 1,
    workloads: 4,
    services: { eks: 1, ecr: 1, lambda: 1, ecs: 1 },
    registries: { 'docker-library': 4, 'redhat-ubi': 1 },
    sources: 6,
    origins: { image: 4, dockerfile: 2 },
    baseStates: { resolved: 5, untracked: 1 },
}

export const containerCurationSampleDetail: CcImageDetail = {
    image: api,
    sources: [
        { uuid: 'sample-src-build', repo: 'acme/payments-api', file: 'Dockerfile', line: 1, stageName: 'build', isFinal: false, rawRef: 'node:20.11.1-alpine3.19 AS build', resolvedRef: 'node:20.11.1-alpine3.19', unresolvedArgs: false },
        api.source!,
    ],
    installs: [
        { sourceUuid: 'sample-src-api', line: 14, manager: 'apk', packages: [{ name: 'curl', spec: 'curl' }, { name: 'tini', spec: 'tini' }, { name: 'git', spec: 'git' }] },
    ],
    packages: { base: 15, added: 3, total: 18 },
    sbomRecorded: true,
}

/** A dockerfile row's detail: the base's packages stand in until the SBOM is recorded. */
export const containerCurationSampleDockerfileDetail: CcImageDetail = {
    image: golang,
    sources: [
        { uuid: 'sample-src-billing', repo: 'acme/billing-svc', file: 'Dockerfile', line: 1, isFinal: true, rawRef: 'golang:1.22-bookworm', resolvedRef: 'golang:1.22-bookworm', unresolvedArgs: false },
        { uuid: 'sample-src-ledger', repo: 'acme/ledger-sync', file: 'build/Dockerfile', line: 3, isFinal: true, rawRef: 'golang:${GO_VERSION}-bookworm', resolvedRef: 'golang:1.22-bookworm', unresolvedArgs: false },
    ],
    installs: [],
    packages: { base: 412, added: 0, total: 412 },
    sbomRecorded: false,
}

const verifyFor = (ref: string, digest: string): CcAlternative['verify'] => [
    { label: 'Confirm the digest the tag resolves to', command: `docker buildx imagetools inspect ${ref}`, note: `The digest should match ${digest}; a vendor rebuild moves the tag.` },
    { label: 'Scan it yourself with Grype', command: `grype ${ref.split(':')[0]}@${digest}` },
    { label: 'Scan it yourself with Trivy', command: `trivy image ${ref.split(':')[0]}@${digest}` },
    { label: 'Record it with Vulnesis', command: `vulnesis image ${ref.split(':')[0]}@${digest}`, note: 'Builds the image\'s SBOM locally and records it for Container curation.' },
]

export const containerCurationSampleAlternatives: CcAlternative[] = [
    {
        ref: 'dhi.io/node:20-alpine3.21', digest: api.best!.digest, versionId: 'sample-v-dhi-node', registry: 'dhi',
        registryName: 'Docker Hardened Images', registryUrl: 'https://hub.docker.com/hardened-images', hardeningProfile: 'hardened',
        accessModel: 'free-account', confidence: 'verified', score: 87, scoreDelta: 41, safety: 96, freshness: 88,
        provenance: 92, maintenance: 85, attackSurface: 70,
        changes: ['distribution release: alpine 3.19 to 3.21', 'runs as non-root user node: file ownership and ports below 1024 may need changes', 'pulling requires a free Docker account'],
        reasons: ['known vulnerabilities (Vulnesis assessment): 37 to 0', 'known exploited vulnerabilities: 1 to 0', 'safety score 96', 'provenance score 92'],
        matchType: 'release-change', sameRegistry: false, sameRepository: false, distroFamily: 'alpine', distroRelease: '3.21',
        purlDistro: 'alpine-3.21', vulns: 0, kev: 0, vulnIds: [], claimDelta: [], vendorClaimed: 0, vendorClaimSource: 'vex',
        builtAt: BASE - 2 * DAY, signature: { status: 'verified' },
        slsaLevel: 3,
        tea: { componentRelease: `${TEA}/componentRelease/00000000-0000-4000-8000-000000000001`, sbom: `${TEA}/artifact/00000000-0000-4000-8000-000000000002/latest`, vendorClaim: `${TEA}/artifact/00000000-0000-4000-8000-000000000003/latest`, trustAnchors: `${TEA}/trust-anchors` },
        verify: verifyFor('dhi.io/node:20-alpine3.21', api.best!.digest),
    },
    {
        ref: 'cgr.dev/chainguard/node:latest', digest: 'sha256:8b7c6d5e4f3a2b1c0d5f1e0c7d2a9b4e8f6c3d1a0b9e8f7c6d5a4b3c2d1e0f9a', versionId: 'sample-v-cg-node', registry: 'chainguard',
        registryName: 'Chainguard Images', registryUrl: 'https://images.chainguard.dev', hardeningProfile: 'distroless',
        accessModel: 'public', confidence: 'verified', score: 85, scoreDelta: 39, safety: 98, freshness: 95,
        provenance: 94, maintenance: 90, attackSurface: 92,
        changes: ['base distribution: alpine to wolfi', 'no shell: RUN steps and exec debugging need a -dev variant or a debug image', 'runtime version: 20.11.1 to 22.11.0'],
        reasons: ['known vulnerabilities (Vulnesis assessment): 37 to 0', 'attack surface score 92'],
        matchType: 'distro-change', sameRegistry: false, sameRepository: false, distroFamily: 'wolfi', distroRelease: 'rolling',
        purlDistro: 'wolfi', vulns: 0, kev: 0, vulnIds: [], claimDelta: [], vendorClaimed: 0, vendorClaimSource: 'vex',
        builtAt: BASE - DAY, signature: { status: 'verified' },
        slsaLevel: 3,
        tea: { componentRelease: `${TEA}/componentRelease/00000000-0000-4000-8000-000000000004`, sbom: `${TEA}/artifact/00000000-0000-4000-8000-000000000005/latest`, trustAnchors: `${TEA}/trust-anchors` },
        verify: verifyFor('cgr.dev/chainguard/node:latest', 'sha256:8b7c6d5e4f3a2b1c0d5f1e0c7d2a9b4e8f6c3d1a0b9e8f7c6d5a4b3c2d1e0f9a'),
    },
    {
        ref: 'docker.io/library/node:20.18.1-alpine3.21', digest: 'sha256:c6d5e4f3a2b1c0d5f1e0c7d2a9b4e8f6c3d1a0b9e8f7c6d5a4b3c2d1e0f9a8b7', versionId: 'sample-v-node-2018', registry: 'docker-library',
        registryName: 'Docker Official Images', registryUrl: 'https://hub.docker.com/_/node', hardeningProfile: 'standard',
        accessModel: 'public', confidence: 'verified', score: 61, scoreDelta: 15, safety: 70, freshness: 80,
        provenance: 40, maintenance: 75, attackSurface: 35,
        changes: ['distribution release: alpine 3.19 to 3.21', 'runtime version: 20.11.1 to 20.18.1'],
        reasons: ['known vulnerabilities (Vulnesis assessment): 37 to 6'],
        matchType: 'release-change', sameRegistry: true, sameRepository: true, distroFamily: 'alpine', distroRelease: '3.21',
        purlDistro: 'alpine-3.21', vulns: 6, kev: 0, vulnIds: ['CVE-2024-45491', 'CVE-2024-45492', 'CVE-2025-0167', 'CVE-2024-11053', 'CVE-2025-0665', 'CVE-2024-9143'],
        claimDelta: ['CVE-2024-9143'], vendorClaimed: 5, vendorClaimSource: 'scout',
        builtAt: BASE - 9 * DAY, signature: null, slsaLevel: null,
        tea: { componentRelease: `${TEA}/componentRelease/00000000-0000-4000-8000-000000000006`, trustAnchors: `${TEA}/trust-anchors` },
        verify: verifyFor('docker.io/library/node:20.18.1-alpine3.21', 'sha256:c6d5e4f3a2b1c0d5f1e0c7d2a9b4e8f6c3d1a0b9e8f7c6d5a4b3c2d1e0f9a8b7'),
    },
]

const dhiPinned = `dhi.io/node:20-alpine3.21@${api.best!.digest}`

const dockerfile = (policy: string, curl: string, git: string): string =>
    `# was: FROM node:20.11.1-alpine3.19\n# policy: ${policy}\nFROM ${dhiPinned}\nUSER root\nRUN apk add --no-cache \\\n        curl=${curl} \\\n        git=${git} \\\n        tini=0.19.0-r3\nUSER node\n`

export const containerCurationSampleMigration: CcMigration = {
    image: api,
    target: {
        versionId: 'sample-v-dhi-node', ref: 'dhi.io/node:20-alpine3.21', digest: api.best!.digest, platform: 'linux/amd64',
        registry: 'dhi', registryName: 'Docker Hardened Images', host: 'dhi.io', repository: 'node', accessModel: 'free-account',
        purlDistro: 'alpine-3.21', hasShell: true, hasPkgManager: true, defaultUser: 'node', devRef: 'dhi.io/node:20-alpine3.21-dev',
        purlType: 'apk', manager: 'apk',
    },
    from: 'node:20.11.1-alpine3.19',
    sources: [api.source!],
    installs: containerCurationSampleDetail.installs,
    packages: [
        { name: 'curl', have: '8.5.0-r0', layerIndex: 5, state: 'ok', picks: { parity: '8.11.1-r0', safest: '8.11.1-r1', latest: '8.11.1-r1', stable: '8.11.1-r0', rolling: '8.11.1-r1' } },
        { name: 'git', have: '2.43.0-r0', layerIndex: 5, state: 'ok', picks: { parity: '2.47.1-r0', safest: '2.47.2-r0', latest: '2.47.2-r0', stable: '2.47.1-r0', rolling: '2.47.2-r0' } },
        { name: 'tini', have: '0.19.0-r2', layerIndex: 5, state: 'ok', picks: { parity: '0.19.0-r3', safest: '0.19.0-r3', latest: '0.19.0-r3', stable: '0.19.0-r3', rolling: '0.19.0-r3' } },
    ],
    baseChanges: [
        { name: 'busybox', have: '1.36.1-r15', target: '1.37.0-r8', change: 'upgraded' },
        { name: 'musl', have: '1.2.4_git20230717-r4', target: '1.2.5-r8', change: 'upgraded' },
        { name: 'libcrypto3', have: '3.1.4-r5', target: '3.3.2-r4', change: 'upgraded' },
        { name: 'apk-tools', have: '2.14.0-r5', change: 'removed' },
        { name: 'ca-certificates', target: '20241121-r1', change: 'new' },
    ],
    policies: ['parity', 'safest', 'latest', 'stable', 'rolling'],
    dockerfiles: {
        parity: dockerfile('parity', '8.11.1-r0', '2.47.1-r0'),
        safest: dockerfile('safest', '8.11.1-r1', '2.47.2-r0'),
        latest: dockerfile('latest', '8.11.1-r1', '2.47.2-r0'),
        stable: dockerfile('stable', '8.11.1-r0', '2.47.1-r0'),
        rolling: dockerfile('rolling', '8.11.1-r1', '2.47.2-r0'),
    },
    setup: {
        login: 'echo "$REGISTRY_TOKEN" | docker login dhi.io --username "$REGISTRY_USERNAME" --password-stdin',
        files: [
            { path: '.env', language: 'dotenv', content: `BASE_IMAGE=${dhiPinned}\nBASE_REGISTRY=dhi.io\n`, note: 'Read by docker compose and by the Dockerfile ARG below.' },
            { path: 'Dockerfile', language: 'dockerfile', content: `ARG BASE_IMAGE=${dhiPinned}\nFROM \${BASE_IMAGE}\n`, note: 'An ARG keeps the base in one place, so CI and renovate change one line.' },
            { path: 'renovate.json', language: 'json', content: '{\n  "packageRules": [\n    {\n      "matchDatasources": ["docker"],\n      "matchPackageNames": ["dhi.io/node"],\n      "pinDigests": true\n    }\n  ]\n}\n', note: 'Keeps the digest pinned and opens a pull request when the vendor rebuilds the tag.' },
            { path: '.github/workflows/build.yml', language: 'yaml', content: '- uses: docker/login-action@v3\n  with:\n    registry: dhi.io\n    username: ${{ secrets.REGISTRY_USERNAME }}\n    password: ${{ secrets.REGISTRY_TOKEN }}\n', note: 'A step to add before the build; store the credentials as repository secrets.' },
        ],
    },
    distro: { distro: 'alpine-3.21', arch: 'amd64', release: 'alpine-3.21', releaseScoped: false },
    picksError: '',
    verify: verifyFor('dhi.io/node:20-alpine3.21', api.best!.digest),
}

// A Dockerfile row's migration: the server diffs the declared base's components
// against the target's, so `packages` is empty and every Dockerfile moves the
// base only. The RUN line from one declaring repository is still listed.
const cgGoPinned = `cgr.dev/chainguard/go:latest@${golang.best!.digest}`

const dockerfileBaseOnly = (policy: string): string =>
    `# was: FROM golang:1.22-bookworm\n# policy: ${policy}\nFROM ${cgGoPinned}\n`

export const containerCurationSampleDockerfileMigration: CcMigration = {
    image: golang,
    target: {
        versionId: 'sample-v-cg-go', ref: 'cgr.dev/chainguard/go:latest', digest: golang.best!.digest, platform: 'linux/amd64',
        registry: 'chainguard', registryName: 'Chainguard Images', host: 'cgr.dev', repository: 'chainguard/go', accessModel: 'public',
        purlDistro: 'wolfi', hasShell: true, hasPkgManager: true, defaultUser: 'nonroot', devRef: 'cgr.dev/chainguard/go:latest-dev',
        purlType: 'apk', manager: 'apk',
    },
    from: golang.ref,
    sources: containerCurationSampleDockerfileDetail.sources.filter(x => x.isFinal),
    installs: [
        { sourceUuid: 'sample-src-billing', line: 4, manager: 'apt', packages: [{ name: 'ca-certificates', spec: 'ca-certificates' }, { name: 'git', spec: 'git' }] },
    ],
    packages: [],
    baseChanges: [
        { name: 'libc6', have: '2.36-9+deb12u9', change: 'removed' },
        { name: 'glibc', target: '2.41-r1', change: 'new' },
        { name: 'ca-certificates', have: '20230311', target: '20241121-r4', change: 'upgraded' },
    ],
    policies: ['parity', 'safest', 'latest', 'stable', 'rolling'],
    dockerfiles: {
        parity: dockerfileBaseOnly('parity'),
        safest: dockerfileBaseOnly('safest'),
        latest: dockerfileBaseOnly('latest'),
        stable: dockerfileBaseOnly('stable'),
        rolling: dockerfileBaseOnly('rolling'),
    },
    setup: {
        login: '',
        files: [
            { path: 'Dockerfile', language: 'dockerfile', content: `ARG BASE_IMAGE=${cgGoPinned}\nFROM \${BASE_IMAGE}\n`, note: 'An ARG keeps the base in one place, so CI and renovate change one line.' },
        ],
    },
    distro: { distro: 'wolfi', arch: 'amd64', release: null, releaseScoped: true },
    picksError: '',
    verify: verifyFor('cgr.dev/chainguard/go:latest', golang.best!.digest),
}
