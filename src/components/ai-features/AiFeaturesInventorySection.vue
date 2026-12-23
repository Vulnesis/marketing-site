<script setup lang="ts">
// AI inventory (#inventory) and the compliance reports built from it (#compliance).
import MarketingShot from '@/components/marketing/marketing-shot.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import { PLAN_STEPS } from '@shared/ai-features-copy'
import AifFlow, { type FlowStep } from './AifFlow.vue'
import AifLinks from './AifLinks.vue'
import AifMore from './AifMore.vue'
import AifPlanSteps from './AifPlanSteps.vue'
import AifTerminal from './AifTerminal.vue'

const flow: FlowStep[] = [
    {
        grow: 1.5,
        nodes: [
            { kicker: 'From your code', title: 'AI-BOM', chips: ['Files', 'Source', 'Commits', 'Infrastructure', 'Variable names'] },
            { kicker: 'From your traffic', title: 'AI Firewall', chips: ['Tools', 'MCP servers', 'Skills', 'Clients'] },
        ],
    },
    { nodes: [{ kicker: 'One list', title: 'AI inventory', body: 'What is declared beside what is carried, so the gaps show.', middle: true }] },
    { nodes: [{ kicker: 'Mapped to', title: 'Three frameworks', chips: ['EU AI Act', 'NIST AI RMF', 'ISO/IEC 42001'], middle: true }] },
    { nodes: [{ kicker: 'Hand over', title: 'PDF, OSCAL or an evidence bundle', end: true }] },
]

const more = [
    { title: 'They support an audit', body: 'Reports map your evidence to each control. They do not certify you, and some controls need documents you upload.' },
    { title: 'Built from work you already do', body: 'Inventory, firewall decisions and triage records feed the same reports.' },
]
</script>

<template>
    <MkBand
        id="inventory"
        tone="sand"
    >
        <div class="inv">
            <div class="aif-head">
                <span class="mk-ey">AI inventory and compliance</span>
                <h2 class="mk-h2">
                    Inventory your AI and <em>report on it for auditors</em>
                </h2>
                <p class="mk-lede">
                    One inventory of the AI your code declares and the tools your agents carry, mapped to the EU AI Act, NIST AI RMF and ISO/IEC 42001.
                </p>
            </div>
            <AifFlow
                label="How code and gateway traffic become compliance reports"
                :steps="flow"
            />
            <div class="aif-split">
                <MarketingShot
                    class="aif-shot inv__shot"
                    name="ai-inventory-detail-spot-v2"
                    theme="light"
                    frame="bare"
                    :width="2400"
                    :height="1688"
                    alt="An AI inventory for one repository, with counts of components, agents, SDKs, models and evidence"
                />
                <div class="aif-stack inv__copy">
                    <h3 class="mk-h3">
                        Generate an AI-BOM
                    </h3>
                    <AifTerminal
                        caption="Free, no account needed"
                        :commands="['vulnesis aibom']"
                    />
                    <p class="mk-body">
                        Writes a CycloneDX 1.7 file. Variable values are never read.
                    </p>
                    <AifLinks
                        :links="[
                            { text: 'AI-BOM', to: '/features/ai-bom' },
                            { text: 'All reports', to: '/features/reports' },
                        ]"
                    />
                </div>
            </div>
            <AifPlanSteps
                id="compliance"
                :steps="PLAN_STEPS.inventory"
            />
            <AifMore
                title="What the reports cover"
                :items="more"
            />
        </div>
    </MkBand>
</template>

<style scoped lang="scss">
@use "@styles/ai-features" as aif;

.inv { @include aif.section; }

.inv__shot { flex: 1 1 560px; }
.inv__copy { flex: 1 1 420px; }
</style>
