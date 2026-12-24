<script setup lang="ts">
import TutorialCodeBlock from '../TutorialCodeBlock.vue'

// No published Vulnesis image exists. The CLI is installed by an initContainer
// into an emptyDir on the shared PATH, so the scan container itself stays a
// stock base image with a read-only root filesystem.
const jobManifest = `apiVersion: batch/v1
kind: Job
metadata:
  name: vulnetix-scan
  namespace: security
spec:
  backoffLimit: 2
  template:
    spec:
      restartPolicy: Never
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
      initContainers:
      # There is no Vulnesis image; fetch the release binary into a shared volume.
      - name: install-vulnetix
        image: alpine:3.20
        command: ["/bin/sh", "-c"]
        args:
          - |
            apk add --no-cache ca-certificates curl tar
            curl -fsSL https://cli.vulnes.is/install.sh \\
              | sh -s -- --install-dir /opt/vulnesis/bin
        volumeMounts:
        - name: cli
          mountPath: /opt/vulnesis/bin
      containers:
      - name: vulnetix
        image: alpine:3.20
        securityContext:
          readOnlyRootFilesystem: true
          allowPrivilegeEscalation: false
          capabilities: { drop: ["ALL"] }
        command: ["/opt/vulnesis/bin/vulnesis"]
        args: ["scan", "--severity", "high"]
        env:
        - name: VULNESIS_ORG_ID
          valueFrom:
            secretKeyRef:
              name: vulnetix-secrets
              key: org-id
        - name: VULNESIS_API_KEY
          valueFrom:
            secretKeyRef:
              name: vulnetix-secrets
              key: api-key
        volumeMounts:
        - name: cli
          mountPath: /opt/vulnesis/bin
        - name: workspace
          mountPath: /workspace
        workingDir: /workspace
      volumes:
      - name: cli
        emptyDir: {}
      - name: workspace
        persistentVolumeClaim:
          claimName: project-source`

const secretManifest = `# Both credentials live in one Secret. The org ID is an identifier, not a
# secret, but keeping the pair together keeps the manifest simple.
apiVersion: v1
kind: Secret
metadata:
  name: vulnetix-secrets
  namespace: security
type: Opaque
stringData:
  org-id: "your-org-uuid"
  api-key: "your-api-key-hex-digest"

---
# Apply with: kubectl apply -f vulnetix-secret.yaml
# Or create directly:
# kubectl create secret generic vulnetix-secrets \\
#   --from-literal=org-id=YOUR_ORG_ID \\
#   --from-literal=api-key=YOUR_API_KEY \\
#   -n security`

const pvManifest = `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: project-source
  namespace: security
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 5Gi

---
# Clone the source, install the CLI, then scan. Two initContainers, one job.
apiVersion: batch/v1
kind: Job
metadata:
  name: vulnetix-scan-with-clone
  namespace: security
spec:
  template:
    spec:
      restartPolicy: Never
      initContainers:
      - name: git-clone
        image: alpine/git:latest
        args: ["clone", "--depth=1", "https://github.com/your-org/your-repo.git", "/workspace"]
        volumeMounts:
        - name: workspace
          mountPath: /workspace
      - name: install-vulnetix
        image: alpine:3.20
        command: ["/bin/sh", "-c"]
        args:
          - |
            apk add --no-cache ca-certificates curl tar
            curl -fsSL https://cli.vulnes.is/install.sh \\
              | sh -s -- --install-dir /opt/vulnesis/bin
        volumeMounts:
        - name: cli
          mountPath: /opt/vulnesis/bin
      containers:
      - name: vulnetix
        image: alpine:3.20
        command: ["/opt/vulnesis/bin/vulnesis"]
        args: ["scan", "--severity", "high"]
        env:
        - name: VULNESIS_ORG_ID
          valueFrom:
            secretKeyRef:
              name: vulnetix-secrets
              key: org-id
        - name: VULNESIS_API_KEY
          valueFrom:
            secretKeyRef:
              name: vulnetix-secrets
              key: api-key
        volumeMounts:
        - name: cli
          mountPath: /opt/vulnesis/bin
        - name: workspace
          mountPath: /workspace
        workingDir: /workspace
      volumes:
      - name: cli
        emptyDir: {}
      - name: workspace
        persistentVolumeClaim:
          claimName: project-source`

const cronJobManifest = `apiVersion: batch/v1
kind: CronJob
metadata:
  name: vulnetix-scheduled-scan
  namespace: security
spec:
  schedule: "0 2 * * 1"  # Every Monday at 02:00
  concurrencyPolicy: Forbid
  successfulJobsHistoryLimit: 3
  failedJobsHistoryLimit: 1
  jobTemplate:
    spec:
      backoffLimit: 2
      template:
        spec:
          restartPolicy: Never
          initContainers:
          - name: git-clone
            image: alpine/git:latest
            args: ["clone", "--depth=1", "https://github.com/your-org/your-repo.git", "/workspace"]
            volumeMounts:
            - name: workspace
              mountPath: /workspace
          - name: install-vulnetix
            image: alpine:3.20
            command: ["/bin/sh", "-c"]
            args:
              - |
                apk add --no-cache ca-certificates curl tar
                curl -fsSL https://cli.vulnes.is/install.sh \\
                  | sh -s -- --install-dir /opt/vulnesis/bin
            volumeMounts:
            - name: cli
              mountPath: /opt/vulnesis/bin
          containers:
          - name: vulnetix
            image: alpine:3.20
            command: ["/bin/sh", "-c"]
            args:
            - |
              export PATH="/opt/vulnesis/bin:$PATH"
              vulnesis auth verify
              vulnesis scan --severity high -o /workspace/dist/results.sarif
            env:
            - name: VULNESIS_ORG_ID
              valueFrom:
                secretKeyRef:
                  name: vulnetix-secrets
                  key: org-id
            - name: VULNESIS_API_KEY
              valueFrom:
                secretKeyRef:
                  name: vulnetix-secrets
                  key: api-key
            volumeMounts:
            - name: cli
              mountPath: /opt/vulnesis/bin
            - name: workspace
              mountPath: /workspace
            workingDir: /workspace
          volumes:
          - name: cli
            emptyDir: {}
          - name: workspace
            emptyDir: {}`
</script>

<template>
    <section
        class="k8s-job mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="k8s-job__header">
                <p class="k8s-job__label mk-ey">Kubernetes</p>
                <h2 class="k8s-job__heading mk-h2">Kubernetes Jobs &amp; CronJobs</h2>
                <p class="k8s-job__sub mk-lede">
                    Deploy Vulnesis as Kubernetes Jobs for one-off scans or CronJobs for
                    scheduled security scanning. Use Kubernetes Secrets to manage your
                    <code>VULNESIS_ORG_ID</code> and PersistentVolumes for workspace data.
                </p>
            </div>

            <div class="k8s-job__content">
                <h3 class="k8s-job__section-title">One-off scan Job</h3>
                <p class="k8s-job__desc">
                    Run a single security scan as a Kubernetes Job. The org ID is injected
                    from a Kubernetes Secret and the workspace is mounted from a
                    PersistentVolumeClaim.
                </p>
                <TutorialCodeBlock
                    :code="jobManifest"
                    language="yaml"
                    filename="vulnetix-job.yaml"
                />

                <h3 class="k8s-job__section-title">Kubernetes Secrets for credentials</h3>
                <p class="k8s-job__desc">
                    Store your Vulnesis org ID as a Kubernetes Secret. Reference it in Job
                    manifests via <code>secretKeyRef</code>.
                </p>
                <TutorialCodeBlock
                    :code="secretManifest"
                    language="yaml"
                    filename="vulnetix-secret.yaml"
                />

                <h3 class="k8s-job__section-title">PersistentVolume with init container</h3>
                <p class="k8s-job__desc">
                    Use a PersistentVolumeClaim for workspace storage and an init container
                    to clone your repository before the scan runs.
                </p>
                <TutorialCodeBlock
                    :code="pvManifest"
                    language="yaml"
                    filename="vulnetix-scan-pvc.yaml"
                />

                <h3 class="k8s-job__section-title">CronJob for scheduled scanning</h3>
                <p class="k8s-job__desc">
                    Schedule recurring scans with a Kubernetes CronJob. This example runs
                    weekly on Monday at 2:00 AM, clones the repository, runs a scan, and
                    uploads the results.
                </p>
                <TutorialCodeBlock
                    :code="cronJobManifest"
                    language="yaml"
                    filename="vulnetix-cronjob.yaml"
                />
            </div>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

@include mk.section;
@include mk.wrap;
@include mk.type;

.k8s-job__header {
    margin: 0 0 40px;

    code {
        font-family: mk.$mono;
        font-size: 0.85em;
        color: var(--vx-ink);
        background: var(--vx-ink-05);
        padding: 2px 8px;
        border-radius: 6px;
    }
}

.k8s-job__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 32px 0 12px;

    &:first-child { margin-top: 0; }
}

.k8s-job__desc {
    max-width: 72ch;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
    margin: 0 0 16px;

    code {
        font-family: mk.$mono;
        font-size: 0.88em;
        color: var(--vx-ink);
        background: var(--vx-ink-05);
        padding: 2px 6px;
        border-radius: 6px;
    }
}
</style>
