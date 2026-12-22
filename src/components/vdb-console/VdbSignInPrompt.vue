<script setup lang="ts">
// Shown wherever a signed-out visitor used to read the Vulnesis VDB without an
// account. Every VDB request carries the visitor's own session token
// (src/stores/vdb-console.ts visitorVdbCredential); there is no anonymous
// token, so the way to search is a free account. The return path brings the
// visitor back here after registering or signing in.
import VxNotice from '@/components/kit/VxNotice.vue'
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const props = withDefaults(defineProps<{
    /** What the visitor was about to do, in a few words: "search vulnerabilities". */
    action?: string
    dense?: boolean
}>(), { action: 'search the Vulnesis VDB', dense: false })

const route = useRoute()
const next = computed(() => encodeURIComponent(route.fullPath))
</script>

<template>
    <VxNotice
        tone="info"
        :dense="dense"
        :title="`Create a free account to ${props.action}`"
        class="vdb-signin-prompt"
    >
        The vulnerability database answers signed-in accounts only. A free Community account is enough, and your searches use its own daily quota.
        <template #actions>
            <VBtn
                size="small"
                color="primary"
                variant="flat"
                :to="`/resolve/register?redirect=${next}`"
            >
                Create a free account
            </VBtn>
            <VBtn
                size="small"
                variant="outlined"
                :to="`/resolve/login?redirect=${next}`"
            >
                Sign in
            </VBtn>
        </template>
    </VxNotice>
</template>
