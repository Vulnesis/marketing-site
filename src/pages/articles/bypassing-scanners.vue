<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { DOCS } from '@/shared/docs-links'

const ga4 = useGA4()
const router = useRouter()
const heroCopied = ref(false)

const copyInstall = (): void => {
    navigator.clipboard.writeText('npx skills add Vulnesis/strix-ai-coding-assistant')
    heroCopied.value = true
    setTimeout(() => { heroCopied.value = false }, 2000)
}

const openDemo = () => {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'article_bypassing_scanners')
    router.push('/request-a-demo')
}

const trackInstall = () => {
    ga4.trackInteraction('plugin_install_clicked', 'engagement', 'article_bypassing_scanners')
}

const problems = [
    {
        icon: 'mdi-brain-off',
        title: 'Context window gone',
        body: 'The agent that wrote the code no longer exists. The session is closed. Asking it to fix a vulnerability means starting cold, with no memory of why that library was chosen, what it replaced, or what breaks if it changes.',
    },
    {
        icon: 'mdi-package-variant-closed-check',
        title: 'Code already shipped',
        body: 'By the time CI/CD runs, the vulnerable package is in the lock file, the PR is merged, and the artifact is staged for deployment. The scanner found it, three steps too late.',
    },
    {
        icon: 'mdi-alert-octagon-outline',
        title: 'Disruptive remediation',
        body: '"Bump to v4 (breaking changes), patch manually, or rip it out and start over." All expensive. All avoidable. All caused by a feedback loop designed around the wrong insertion point.',
    },
]

const hooks = [
    {
        name: 'Manifest Edit Gate',
        trigger: 'Edit dependency file',
        icon: 'mdi-file-document-edit-outline',
        description: 'Fires before any edit is written to package.json, requirements.txt, go.mod, or 11 other manifest formats. Surfaces vulnerability counts, severity, Safe Harbour score, and the latest safe version, all before the dependency is added.',
    },
    {
        name: 'Post-Install Scan',
        trigger: 'npm/pip/cargo install',
        icon: 'mdi-package-variant-closed-check',
        description: 'Auto-scans after 23+ install command patterns across npm, pip, cargo, go get, gem, composer, and more. Generates a CycloneDX v1.7 SBOM and reports findings with severity and next steps.',
    },
    {
        name: 'Pre-Commit Scan',
        trigger: 'git commit',
        icon: 'mdi-source-commit',
        description: 'Scans all staged manifest files in the background when you commit. Extracts up to 50 packages, runs async VDB searches, and reports before your next keypress, without blocking the commit.',
    },
    {
        name: 'Session Dashboard',
        trigger: 'Session start',
        icon: 'mdi-view-dashboard-outline',
        description: 'Shows your vulnerability posture when you open Claude Code: open, investigating, fixed, and risk-accepted counts. Last scan timestamp. Tracked manifests. Starts every session with a clear picture.',
    },
    {
        name: 'Stop Reminder',
        trigger: 'Session end',
        icon: 'mdi-bell-ring-outline',
        description: 'Before the session closes, surfaces up to 3 unresolved P1/P2 vulnerabilities with suggested next actions. The one guard against losing track when context pressure makes you want to move on.',
    },
    {
        name: 'Context Injection',
        trigger: 'Every message',
        icon: 'mdi-brain',
        description: 'Detects CVE/GHSA IDs in every message and injects prior triage context: threat model, CWSS score, PoC status, VEX state. Your AI Coding Agent always knows what you already decided about a vulnerability.',
    },
]

const signals = [
    {
        icon: 'mdi-chart-line',
        label: 'EPSS Scoring',
        description: 'The probability a CVE will be exploited in the wild within the next 30 days. A CVSS 9.8 with 0.1% EPSS is background noise. A CVSS 5.0 with 87% EPSS is your actual emergency.',
    },
    {
        icon: 'mdi-shield-alert-outline',
        label: 'CISA KEV',
        description: 'CISA\'s Known Exploited Vulnerabilities catalog. If a CVE appears here, exploitation is confirmed and active. No triage needed: fix it.',
    },
    {
        icon: 'mdi-anchor',
        label: 'Safe Harbour Score',
        description: 'Shows you which versions have fewer known vulnerabilities than the one you\'re on. Not just "upgrade to latest", you can see which versions fix what you need without introducing new problems. Eliminates the 97.5% of findings that aren\'t actionable.',
    },
    {
        icon: 'mdi-bug-check-outline',
        label: 'PoC Intelligence',
        description: 'Live exploit data from ExploitDB, Metasploit, Nuclei, GitHub PoCs, VulnCheck XDB, and CrowdSec. If working exploit code exists, you need to know, and so does your AI Coding Agent.',
    },
]

const skills = [
    {
        command: '/vulnetix:package-search',
        title: 'Package Risk Assessment',
        description: 'Search packages across 7 ecosystems before adding a dependency. See vulnerability counts, severity distribution, Safe Harbour confidence, and Dependabot coverage.',
        tags: ['7 Ecosystems', 'Safe Harbour Score', 'Dependabot'],
    },
    {
        command: '/vulnetix:exploits',
        title: 'Exploit Intelligence',
        description: 'Deep-dive exploit analysis with MITRE ATT&CK mapping, CWSS priority scoring, and proof-of-concept caching. Fetches from ExploitDB, Metasploit, Nuclei, GitHub PoCs, VulnCheck XDB, and CrowdSec.',
        tags: ['CWSS Scoring', 'ATT&CK Mapping', '6 Sources'],
    },
    {
        command: '/vulnetix:fix',
        title: 'Fix Intelligence',
        description: 'Concrete remediation with Safe Harbour confidence tiers. Options ranked: inline as first-party code, version bump, patch, workaround, advisory. Backs up manifests, runs dry-run, re-scans after fix.',
        tags: ['Auto-verify', 'Rollback', '5 Fix Types'],
    },
    {
        command: '/vulnetix:vuln',
        title: 'Vulnerability Lookup',
        description: 'Look up any vulnerability by ID across 78+ formats (CVE, GHSA, PYSEC, RUSTSEC, GO, and more), or list all vulnerabilities for a package with prior triage status.',
        tags: ['78+ ID Formats', 'Package Mode'],
    },
    {
        command: '/vulnetix:exploits-search',
        title: 'Exploit Discovery',
        description: 'Search for actively exploited vulnerabilities across your tech stack. Filter by ecosystem, severity, source, EPSS score, maturity, KEV status, and ransomware campaign association.',
        tags: ['Natural Language', 'CISA KEV', 'CrowdSec'],
    },
    {
        command: '/vulnetix:remediation',
        title: 'Remediation Planning',
        description: 'Context-aware remediation plans: registry fixes with confidence tiers, upstream commits, distribution patches, workarounds with effectiveness scores, and per-package-manager verification commands.',
        tags: ['V2 API', 'Distro Patches', 'Verification Steps'],
    },
]

const compareRows = [
    { aspect: 'When it runs', old: 'After push to CI/CD', plugin: 'As you type, before the edit saves' },
    { aspect: 'Who sees results', old: 'Security team, via ticket', plugin: 'Developer + AI Coding Agents, inline' },
    { aspect: 'AI context available', old: 'None, session is closed', plugin: 'Full, same coding session' },
    { aspect: 'Feedback loop', old: 'Days to weeks', plugin: 'Seconds' },
    { aspect: 'Remediation', old: 'Rip out, patch major version, or accept risk', plugin: 'Choose a safe version before committing' },
    { aspect: 'False positive burden', old: 'High, team triages everything', plugin: 'Filtered at source by EPSS + Safe Harbour' },
]
</script>

<template>
    <SeoPageLayout
        title="Bypassing the need for scanners"
        description="Traditional vulnerability scanners fire after the code is already written, committed, and pushed. The feedback loop is architecturally broken. Here's why AI coding agents make the old model obsolete."
        keywords="AI coding agents, vulnerability scanners, shift-left, pre-commit security, SCA, SAST, AI assistants, Strix AI, supply chain security, developer workflow"
    >
        <MkHero
            eyebrow="AI coding agents"
            lede="Traditional vulnerability scanners fire after the code is already written, committed, and pushed. The developer has moved on. The AI agent's context window is closed. The feedback loop is architecturally broken, and patching it with faster CI/CD doesn't fix the underlying problem."
        >
            <template #title>
                Bypassing the need<br>for scanners
            </template>
            <template #actions>
                <a
                    href="https://github.com/Vulnesis/strix-ai-coding-assistant"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-hero-btn mk-hero-btn--sand"
                    @click="trackInstall"
                >
                    <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                    ><path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12" /></svg>
                    View on GitHub
                </a>
                <a
                    :href="DOCS.pix"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-hero-btn mk-hero-btn--mint"
                >
                    Read the docs
                </a>
            </template>
        </MkHero>

        <!-- ─── The pipeline trap ─────────────────────────────────────────── -->
        <MkBand :wrap="false">
            <div class="mk-wrap">
                <div class="stats">
                    <div class="stats__item">
                        <span class="mk-stat">97.5%</span>
                        <span class="stats__label">of SBOM scanner findings are not actionable</span>
                    </div>
                    <div class="stats__item">
                        <span class="mk-stat">270 days</span>
                        <span class="stats__label">average time to remediate a vulnerability</span>
                    </div>
                    <div class="stats__item">
                        <span class="mk-stat">Zero</span>
                        <span class="stats__label">AI context remaining when the scanner runs</span>
                    </div>
                </div>
            </div>
            <div class="mk-wrap mk-wrap--prose">
                <p class="mk-ey">
                    The pipeline trap
                </p>
                <h2 class="mk-h2">
                    You're always too late.
                </h2>
                <div class="mk-prose prose-top">
                    <p>
                        Pipeline scanning was designed for a world where a human wrote the code, pushed it, and waited.
                        It made sense when the feedback loop was measured in hours and a developer could hold context
                        across a working day.
                    </p>
                    <p>
                        That world is over. AI coding agents write code at machine speed. Context windows close. Sessions
                        end. When a pipeline scanner reports a vulnerability three steps after the fact, the question
                        it's asking, "go back and fix this", has no good answer in an agentic workflow. The agent
                        that wrote the code doesn't exist anymore.
                    </p>
                    <p>
                        The right place to catch a bad dependency is <em>before the edit is written</em>, not after
                        the artifact is built.
                    </p>
                </div>
            </div>
            <div class="mk-wrap">
                <div class="mk-g3 cards-top">
                    <div
                        v-for="p in problems"
                        :key="p.title"
                        class="mk-card"
                    >
                        <VIcon
                            :icon="p.icon"
                            size="24"
                            class="card-icon"
                        />
                        <h3 class="mk-card__title">
                            {{ p.title }}
                        </h3>
                        <p class="mk-card__desc">
                            {{ p.body }}
                        </p>
                    </div>
                </div>
            </div>
        </MkBand>

        <!-- ─── The training gap ──────────────────────────────────────────── -->
        <MkBand tone="sand">
            <div class="mk-head">
                <p class="mk-ey">
                    The training gap
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    The model doesn't know what it doesn't know.
                </h2>
            </div>
            <div class="gap__layout">
                <div class="gap__timeline">
                    <p class="gap__timeline-label">
                        Model training data
                    </p>
                    <div class="gap__timeline-track">
                        <div class="gap__timeline-bar gap__timeline-bar--safe">
                            <VIcon
                                icon="mdi-check-circle-outline"
                                size="16"
                            />
                            <span>Known safe packages</span>
                        </div>
                        <div class="gap__timeline-bar gap__timeline-bar--gap">
                            <span>Training cutoff</span>
                        </div>
                        <div class="gap__timeline-bar gap__timeline-bar--unknown">
                            <VIcon
                                icon="mdi-alert-octagon-outline"
                                size="16"
                            />
                            <span>CVEs published after cutoff</span>
                        </div>
                    </div>
                    <p class="gap__timeline-note">
                        Log4Shell (Dec 2021), XZ Utils (Mar 2024), and thousands of others were published
                        after training snapshots. Models trained before these events will confidently
                        suggest the vulnerable versions.
                    </p>
                </div>
                <div class="gap__bullets">
                    <div class="gap__bullet">
                        <VIcon
                            icon="mdi-clock-alert-outline"
                            size="20"
                            class="gap__bullet-icon"
                        />
                        <div>
                            <strong>Training data is frozen in time.</strong>
                            <p>Knowledge cutoffs are measured in months to years. New CVEs are published daily. The gap grows continuously.</p>
                        </div>
                    </div>
                    <div class="gap__bullet">
                        <VIcon
                            icon="mdi-scale-unbalanced"
                            size="20"
                            class="gap__bullet-icon"
                        />
                        <div>
                            <strong>Bad examples vastly outnumber good ones.</strong>
                            <p>GitHub hosts far more code using vulnerable libraries than patched equivalents. The model's prior is shaped by the majority, which is often insecure.</p>
                        </div>
                    </div>
                    <div class="gap__bullet">
                        <VIcon
                            icon="mdi-database-off-outline"
                            size="20"
                            class="gap__bullet-icon"
                        />
                        <div>
                            <strong>No access to live exploit intelligence.</strong>
                            <p>The model cannot query EPSS scores, CISA KEV, PoC databases, or your organization's triage history. It has no mechanism to self-correct for what it doesn't know.</p>
                        </div>
                    </div>
                    <div class="gap__callout">
                        <VIcon
                            icon="mdi-lightning-bolt"
                            size="18"
                            class="gap__callout-icon"
                        />
                        <p>The plugin injects live VDB intelligence into every AI Coding Agent message that references a vulnerability, filling the gap the training data cannot close.</p>
                    </div>
                </div>
            </div>
        </MkBand>

        <!-- ─── The new paradigm ──────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    A better approach
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Security inside the coding loop.
                </h2>
                <p class="mk-lede">
                    The difference is the insertion point, not speed. Catching a bad dependency before the edit
                    is written costs nothing. Catching it after the code ships costs everything.
                </p>
            </div>
            <div class="compare-wrap">
                <table class="compare-table">
                    <thead>
                        <tr>
                            <th class="compare-table__aspect" />
                            <th class="compare-table__old">
                                <span class="compare-table__badge compare-table__badge--old">Old way</span>
                                Pipeline scanning
                            </th>
                            <th class="compare-table__new">
                                <span class="compare-table__badge compare-table__badge--new">Plugin way</span>
                                Edit-time intelligence
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="row in compareRows"
                            :key="row.aspect"
                        >
                            <td class="compare-table__aspect-cell">
                                {{ row.aspect }}
                            </td>
                            <td class="compare-table__old-cell">
                                {{ row.old }}
                            </td>
                            <td class="compare-table__new-cell">
                                {{ row.plugin }}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </MkBand>

        <!-- ─── Six hooks ─────────────────────────────────────────────────── -->
        <MkBand flush>
            <div class="mk-head">
                <p class="mk-ey">
                    Inside the coding loop
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Six hooks. Always on.
                </h2>
                <p class="mk-lede">
                    Automated security gates woven into your AI Coding Agent workflow. They inform, and never block.
                </p>
            </div>
            <div class="mk-g3">
                <div
                    v-for="hook in hooks"
                    :key="hook.name"
                    class="mk-card"
                >
                    <VIcon
                        :icon="hook.icon"
                        size="22"
                        class="card-icon"
                    />
                    <span class="mk-card__ey">{{ hook.trigger }}</span>
                    <h3 class="mk-card__title">
                        {{ hook.name }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ hook.description }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── Intelligence, not scanning ────────────────────────────────── -->
        <MkBand tone="ink">
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    Intelligence, not scanning
                </p>
                <h2 class="mk-h2 mk-h2--on-dark mk-h2--narrow">
                    Skip the scan. Use the signal.
                </h2>
                <p class="mk-lede mk-lede--on-dark">
                    Scanning generates volume. Intelligence filters it. Most SBOM-based findings are unactionable
                    because they lack context: is this CVE actually exploitable? Is there a working PoC?
                    Does this library path even execute in your runtime? The plugin answers these questions
                    before a finding ever appears.
                </p>
            </div>
            <div class="mk-g4">
                <div
                    v-for="s in signals"
                    :key="s.label"
                    class="mk-card mk-card--dark"
                >
                    <VIcon
                        :icon="s.icon"
                        size="28"
                        class="card-icon card-icon--on-dark"
                    />
                    <h3 class="mk-card__title">
                        {{ s.label }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ s.description }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── Skills ────────────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    On-demand commands
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Six skills. One slash.
                </h2>
                <p class="mk-lede">
                    Beyond the always-on hooks, six interactive skills cover the full vulnerability workflow,
                    from researching a package before you add it to verifying a fix after you apply it.
                </p>
            </div>
            <div class="mk-g3">
                <div
                    v-for="skill in skills"
                    :key="skill.command"
                    class="mk-card"
                >
                    <code class="skill-cmd">{{ skill.command }}</code>
                    <h3 class="mk-card__title">
                        {{ skill.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ skill.description }}
                    </p>
                    <div class="skill-tags">
                        <span
                            v-for="tag in skill.tags"
                            :key="tag"
                            class="mk-pill"
                        >{{ tag }}</span>
                    </div>
                </div>
            </div>
        </MkBand>

        <!-- ─── Install ───────────────────────────────────────────────────── -->
        <MkBand
            flush
            class="install"
        >
            <div class="mk-head mk-head--center">
                <p class="mk-ey">
                    Get started
                </p>
                <h2 class="mk-h2">
                    One command.
                </h2>
                <p class="mk-lede">
                    Works with 41+ Agents that support SKILLS.md and Tool calling.
                </p>
            </div>
            <div class="mk-term install__cmd">
                <code>npx skills add Vulnesis/strix-ai-coding-assistant</code>
                <button
                    type="button"
                    class="install__copy"
                    aria-label="Copy install command"
                    @click="copyInstall"
                >
                    {{ heroCopied ? '✓' : 'Copy' }}
                </button>
            </div>
            <p class="install__verify">
                Full documentation at <a
                    :href="DOCS.pix"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-lk"
                >Strix docs</a>.
            </p>
        </MkBand>

        <MkCta
            lede="The plugin catches it before the edit is saved: in the session, with full context, while AI Coding Agents can still steer a different way."
            location="article_bypassing_scanners"
        >
            <template #title>
                Your next vulnerable dependency<br>is the one <em>you're about to add.</em>
            </template>
            <template #actions>
                <a
                    href="https://github.com/Vulnesis/strix-ai-coding-assistant"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-cta__btn mk-cta__btn--sand"
                    @click="trackInstall"
                >
                    View on GitHub
                </a>
                <button
                    type="button"
                    class="mk-cta__btn mk-cta__btn--ghost get-demo"
                    @click="openDemo"
                >
                    Request a demo
                </button>
            </template>
            <p class="cta-privacy">
                <VIcon
                    icon="mdi-shield-lock-outline"
                    size="14"
                />
                No code leaves your machine: only dependency names and versions are sent to the VDB API.
            </p>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;
@include mk.prose;

.card-icon {
    color: var(--vx-mint-strong);
    margin-bottom: 12px;

    &--on-dark { color: var(--vx-mint); }
}

.prose-top { margin-top: 24px; }
.cards-top { margin-top: 40px; }

// ── Stats (moved out of the hero) ─────────────────────
.stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px;
    margin-bottom: 64px;

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.stats__item {
    padding-top: 18px;
    border-top: 1px solid mk.$hair;
}

.stats__label {
    display: block;
    margin-top: 10px;
    font-size: 14px;
    line-height: 1.5;
    color: var(--vx-fg-muted);
}

// ── Training gap (sand band) ──────────────────────────
.gap__layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 56px;
    align-items: start;

    @media (max-width: mk.$bp-md) {
        grid-template-columns: minmax(0, 1fr);
        gap: 40px;
    }
}

.gap__timeline-label {
    margin: 0 0 14px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);
}

.gap__timeline-track {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 20px;
}

.gap__timeline-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 14px 16px;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 600;
    color: var(--vx-ink);

    &--safe {
        width: 55%;
        background: color-mix(in srgb, var(--vx-mint-light) 22%, var(--vx-white));
        border: 1px solid color-mix(in srgb, var(--vx-mint-light) 60%, transparent);
    }

    &--gap {
        align-self: flex-start;
        width: 18%;
        margin-left: 55%;
        justify-content: center;
        font-family: mk.$mono;
        font-size: 11px;
        background: var(--vx-sand-amber-15);
        border: 1px dashed var(--vx-sand-amber);
    }

    &--unknown {
        width: 45%;
        margin-left: 55%;
        margin-top: -4px;
        background: var(--vx-coral-15);
        border: 1px solid var(--vx-coral-30);
    }
}

.gap__timeline-note {
    margin: 0;
    padding-left: 14px;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
    border-left: 2px solid mk.$hair;
}

.gap__bullets {
    display: flex;
    flex-direction: column;
    gap: 24px;
}

.gap__bullet {
    display: flex;
    gap: 14px;
    align-items: flex-start;

    strong {
        display: block;
        margin-bottom: 4px;
        font-size: 16px;
        font-weight: 600;
        color: var(--vx-ink);
    }

    p {
        margin: 0;
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
    }
}

.gap__bullet-icon,
.gap__callout-icon {
    flex-shrink: 0;
    margin-top: 2px;
    color: var(--vx-mint-strong);
}

.gap__callout {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    margin-top: 8px;
    padding: 16px;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;

    p {
        margin: 0;
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-ink);
    }
}

// ── Compare table ─────────────────────────────────────
.compare-wrap {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    border-radius: 14px;
    border: 1px solid mk.$hair-soft;
}

.compare-table {
    width: 100%;
    min-width: 540px;
    border-collapse: collapse;
    background: var(--vx-white);

    th, td {
        padding: 16px 20px;
        text-align: left;
        border-bottom: 1px solid mk.$hair-soft;
    }

    tr:last-child td { border-bottom: none; }

    thead th {
        font-size: 14px;
        font-weight: 600;
        vertical-align: bottom;
        background: var(--vx-ink-05);
    }
}

.compare-table__aspect { width: 22%; }

.compare-table__old {
    width: 39%;
    color: var(--vx-fg-muted);
}

.compare-table__new {
    width: 39%;
    color: var(--vx-ink);
}

.compare-table__badge {
    display: block;
    width: fit-content;
    margin-bottom: 6px;
    padding: 3px 8px;
    border-radius: 999px;
    font-family: mk.$mono;
    font-size: 11px;
    font-weight: 400;
    letter-spacing: 0.12em;
    text-transform: uppercase;

    &--old {
        background: mk.ink(6%);
        color: var(--vx-fg-muted);
    }

    &--new {
        background: var(--vx-ink);
        color: var(--vx-mint);
    }
}

.compare-table__aspect-cell {
    font-size: 14px;
    font-weight: 600;
    color: var(--vx-ink);
}

.compare-table__old-cell {
    font-size: 14px;
    line-height: 1.5;
    color: var(--vx-fg-muted);
}

.compare-table__new-cell {
    font-size: 14px;
    font-weight: 500;
    line-height: 1.5;
    color: var(--vx-ink);
}

// ── Skills ────────────────────────────────────────────
.skill-cmd {
    display: inline-block;
    margin-bottom: 4px;
    font-family: mk.$mono;
    font-size: 13px;
    color: mk.$mint-on-light;
}

.skill-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 14px;
}

// ── Install ───────────────────────────────────────────
.install__cmd {
    display: flex;
    align-items: center;
    gap: 12px;
    max-width: 640px;
    margin: 0 auto;

    code {
        flex: 1;
        min-width: 0;
        overflow-x: auto;
        white-space: nowrap;
        color: var(--vx-mint);
    }
}

.install__copy {
    flex-shrink: 0;
    padding: 6px 14px;
    border: 0;
    border-radius: 6px;
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-ink);
    background: var(--vx-mint);
    cursor: pointer;

    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 3px; }
}

.install__verify {
    margin: 20px 0 0;
    text-align: center;
    font-size: 15px;
    color: var(--vx-fg-muted);
}

.cta-privacy {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin: 24px 0 0;
    font-size: 13px;
    color: mk.$on-dark-faint;
}
</style>
