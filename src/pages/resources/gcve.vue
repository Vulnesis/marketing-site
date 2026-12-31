<script setup lang="ts">
/** /resources/gcve: what GCVE and a GNA are. Every fact is from gcve.eu; check it there before a change. */
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { useGA4 } from '@shared/ga4-client'
import { onMounted } from 'vue'

const ga4 = useGA4()

const CHECKED_ON = '30 December 2026'

onMounted(() => {
    ga4.trackPageView('/resources/gcve')
})
</script>

<template>
    <SeoPageLayout
        title="What is GCVE? Ids, GNAs and how to publish"
        description="GCVE is an open way to give vulnerabilities an identifier. How to read a GCVE id, what a GNA is, where to look one up, and how to become one."
        keywords="GCVE, what is GCVE, GNA, GCVE Numbering Authority, GCVE id, GCVE vs CVE, become a GNA, GCVE-BCP-03, GCVE-BCP-05, db.gcve.eu"
    >
        <div class="gcve-page">
            <MkHero
                eyebrow="Guide"
                :meta="`Checked against gcve.eu on ${CHECKED_ON}`"
            >
                <template #title>
                    What is GCVE?
                </template>
                <template #lede>
                    <p class="mk-hero__lede">
                        GCVE (Global CVE Allocation System) is an open way to give vulnerabilities an identifier and
                        to share records about them. It is run by CIRCL, the Computer Incident Response Center
                        Luxembourg. Many organisations can publish, each under its own number, and nobody has to wait
                        for a central office to hand out identifiers.
                    </p>
                    <p class="mk-hero__lede">
                        GCVE does not replace CVE. Every CVE id has a place in it.
                    </p>
                </template>
            </MkHero>

            <MkBand id="guide">
                <div class="mk-prose">
                    <h2 id="read-an-id">
                        How to read a GCVE id
                    </h2>
                    <p><code>GCVE-&lt;GNA-ID&gt;-&lt;YEAR&gt;-&lt;UNIQUE-ID&gt;</code></p>
                    <ul>
                        <li><code>GCVE-1-2025-00001</code> was issued by number 1, which is CIRCL.</li>
                        <li><code>GCVE-0-2023-40224</code> is the same vulnerability as <code>CVE-2023-40224</code>. Number 0 is reserved for CVE.</li>
                        <li>
                            <a href="/vdb/GCVE-110-2026-000033525"><code>GCVE-110-2026-000033525</code></a> was issued by
                            number 110, which is Vulnesis.
                        </li>
                    </ul>

                    <h2 id="gna">
                        What is a GNA?
                    </h2>
                    <p>
                        A GNA (GCVE Numbering Authority) is an organisation that may issue GCVE ids. It decides itself what
                        it gives an id to and when it publishes. The
                        <a
                            href="https://gcve.eu/gna/"
                            target="_blank"
                            rel="noopener"
                        >public directory</a>
                        has 50 entries ({{ CHECKED_ON }}). A few of them are reserved, for example for CVE and for tests.
                    </p>

                    <h2 id="look-up">
                        Look up an id
                    </h2>
                    <ul>
                        <li>
                            <a
                                href="https://db.gcve.eu"
                                target="_blank"
                                rel="noopener"
                            >db.gcve.eu</a>
                            has CVE records and the records of the GNAs it imports.
                        </li>
                        <li>A Vulnesis id, or any CVE id: <code>https://www.vulnes.is/vdb/&lt;id&gt;</code></li>
                        <li>
                            Our records in bulk, free under CC BY 4.0:
                            <a
                                href="https://github.com/Vulnesis/advisory-database"
                                target="_blank"
                                rel="noopener"
                            >github.com/Vulnesis/advisory-database</a>,
                            or as files with daily changes from
                            <a
                                href="https://gcve.vulnes.is/"
                                target="_blank"
                                rel="noopener"
                            >gcve.vulnes.is</a>
                        </li>
                    </ul>

                    <h2 id="cite">
                        Cite the Vulnesis Advisory Database
                    </h2>
                    <p>
                        Vulnesis. <em>Vulnesis Advisory Database (GCVE GNA 110)</em>. https://gcve.vulnes.is/. Accessed on
                        YYYY-MM-DD.
                    </p>
                    <p>
                        For one record, add its id and its page, for example
                        <code>https://www.vulnes.is/vdb/GCVE-110-2026-000000001</code>. If the record republishes another
                        publisher's advisory, credit that publisher too. Reference managers can read
                        <a href="/CITATION.cff">CITATION.cff</a>.
                    </p>

                    <h2 id="become-a-gna">
                        Become a GNA
                    </h2>
                    <p>You qualify if one of these is true:</p>
                    <ul>
                        <li>You are already a CVE Numbering Authority.</li>
                        <li>You are a CSIRT or CERT that is listed by FIRST, or belongs to the EU CSIRTs Network or TF-CSIRT.</li>
                        <li>You regularly publish vulnerabilities in your own products and have an official CPE vendor name.</li>
                        <li>You have a public disclosure policy and publish new records in the GCVE format (BCP-05).</li>
                    </ul>
                    <p>
                        Write to <a href="mailto:gna@gcve.eu">gna@gcve.eu</a> with your organisation's name and the addresses
                        of your policy and data. The
                        <a
                            href="https://gcve.eu/faq/"
                            target="_blank"
                            rel="noopener"
                        >GCVE FAQ</a>
                        has the current rules.
                    </p>

                    <h2 id="publish">
                        Publish your records
                    </h2>
                    <ol>
                        <li>Write each record in the GCVE format (BCP-05).</li>
                        <li>Put all records in one file, one record on each line, at <code>/dumps/gna-&lt;your number&gt;.ndjson</code>.</li>
                        <li>Offer the newest records at <code>/api/gcve/publication</code>.</li>
                        <li>Give the directory your base address. Others can then import your data by themselves.</li>
                        <li>When a record is wrong, keep the id and mark it as withdrawn. Someone may already depend on it.</li>
                    </ol>
                    <p>
                        The formats and addresses are described in the
                        <a
                            href="https://gcve.eu/bcp/"
                            target="_blank"
                            rel="noopener"
                        >GCVE best current practices</a>.
                    </p>
                </div>
            </MkBand>
        </div>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

.gcve-page {
    @include mk.root;
    @include mk.type;
    @include mk.layout;
    @include mk.prose;
}
</style>
