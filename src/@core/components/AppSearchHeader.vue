<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { useRouter } from 'vue-router'
import { Client } from '@shared/utils'
import SearchResultDependency from '@/@core/components/search/SearchResultDependency.vue'
import SearchResultIssue from '@/@core/components/search/SearchResultIssue.vue'
import SearchResultRepository from '@/@core/components/search/SearchResultRepository.vue'
import SearchResultCampaign from '@/@core/components/search/SearchResultCampaign.vue'
import SearchResultPolicy from '@/@core/components/search/SearchResultPolicy.vue'
import SearchResultArtifact from '@/@core/components/search/SearchResultArtifact.vue'

const props = defineProps({
    title: {
        type: String,
        required: false,
        default: 'Search Across Your Security Data',
    },
    subtitle: {
        type: String,
        required: false,
        default: 'Find dependencies, issues, repositories, campaigns, policies, and artifacts',
    },
    customClass: {
        type: String,
        required: false,
    },
})

const router = useRouter()
const client = new Client()

// Search state
const searchQuery = ref('')
const searchResults = ref<any>(null)
const isSearching = ref(false)
const showResults = ref(false)
const searchTimeout = ref<NodeJS.Timeout | null>(null)

// Search input ref for focus management
const searchInputRef = ref()

// Debounced search function
const performSearch = async (query: string) => {
    if (!query || query.trim().length < 2) {
        searchResults.value = null
        showResults.value = false
        
        return
    }

    isSearching.value = true

    try {
        const response = await client.get(`/search?q=${encodeURIComponent(query.trim())}`)

        if (response.data?.success) {
            searchResults.value = response.data.results
            showResults.value = true
        } else {
            searchResults.value = null
            showResults.value = false
        }
    } catch (error) {
        console.error('Search failed:', error)
        searchResults.value = null
        showResults.value = false
    } finally {
        isSearching.value = false
    }
}

// Watch for search query changes with debounce
watch(searchQuery, newQuery => {
    if (searchTimeout.value) {
        clearTimeout(searchTimeout.value)
    }

    if (!newQuery || newQuery.trim().length < 2) {
        searchResults.value = null
        showResults.value = false
        
        return
    }

    searchTimeout.value = setTimeout(() => {
        performSearch(newQuery)
    }, 300)
})

// Navigation handlers for each result type
const handleDependencySelect = (dependency: any) => {
    router.push(`/dependency/${encodeURIComponent(dependency.name)}/${encodeURIComponent(dependency.version)}`)
    hideResults()
}

const handleIssueSelect = (issue: any) => {
    router.push(`/issue/${issue.uuid}`)
    hideResults()
}

const handleRepositorySelect = (repository: any) => {
    // Extract org and repo name from fullName (format: "org/repo")
    const [orgName, repoName] = repository.fullName.split('/')

    router.push(`/repository/${encodeURIComponent(orgName)}/${encodeURIComponent(repoName)}`)
    hideResults()
}

const handleCampaignSelect = (campaign: any) => {
    router.push(`/resolve/campaigns/${campaign.uuid}`)
    hideResults()
}

const handlePolicySelect = (policy: any) => {
    router.push(`/triage/policy/${policy.uuid}`)
    hideResults()
}

const handleArtifactSelect = (artifact: any) => {
    router.push(`/artifacts?search=${artifact.uuid}`)
    hideResults()
}

// Utility functions
const hideResults = () => {
    showResults.value = false
    searchQuery.value = ''
}

const onInputFocus = () => {
    if (searchResults.value && searchQuery.value.trim().length >= 2) {
        showResults.value = true
    }
}

const onInputBlur = () => {
    // Delay hiding results to allow for clicks
    setTimeout(() => {
        showResults.value = false
    }, 200)
}

// Keyboard navigation
const onKeydown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
        hideResults()
    }
}

// Computed properties for result counts
const totalResults = computed(() => {
    if (!searchResults.value) return 0

    return (searchResults.value.dependencies?.length || 0) +
           (searchResults.value.issues?.length || 0) +
           (searchResults.value.repositories?.length || 0) +
           (searchResults.value.campaigns?.length || 0) +
           (searchResults.value.policies?.length || 0) +
           (searchResults.value.artifacts?.length || 0)
})

const hasResults = computed(() => totalResults.value > 0)

const getSectionCount = (section: string) => {
    return searchResults.value?.[section]?.length || 0
}
</script>

<template>
    <!-- 👉 Enhanced Search Header -->
    <VCard
        flat
        class="text-center search-header"
        :class="props.customClass"
    >
        <VCardText>
            <h5 class="text-h5 font-weight-semibold mb-2">
                {{ props.title }}
            </h5>

            <!-- 👉 Enhanced Search Input with Results -->
            <div class="search-container position-relative">
                <VTextField
                    ref="searchInputRef"
                    v-model="searchQuery"
                    placeholder="Search dependencies, issues, repositories, campaigns, policies, artifacts..."
                    class="search-header-input mx-auto"
                    density="comfortable"
                    clearable
                    @focus="onInputFocus"
                    @blur="onInputBlur"
                    @keydown="onKeydown"
                >
                    <template #prepend-inner>
                        <VIcon
                            icon="mdi-magnify"
                            size="20"
                            class="text-medium-emphasis"
                        />
                    </template>

                    <template #append-inner>
                        <VProgressCircular
                            v-if="isSearching"
                            indeterminate
                            size="16"
                            width="2"
                            color="primary"
                        />
                    </template>
                </VTextField>

                <!-- 👉 Search Results Dropdown -->
                <VCard
                    v-if="showResults"
                    class="search-results-dropdown"
                    elevation="8"
                    rounded="lg"
                >
                    <VCardText v-if="isSearching" class="text-center py-4">
                        <VProgressCircular
                            indeterminate
                            size="24"
                            color="primary"
                        />
                        <div class="text-body-2 mt-2">Searching...</div>
                    </VCardText>

                    <div v-else-if="!hasResults" class="text-center py-6">
                        <VIcon
                            icon="mdi-magnify"
                            size="48"
                            class="text-disabled mb-3"
                        />
                        <div class="text-h6 text-medium-emphasis mb-2">No results found</div>
                        <div class="text-body-2 text-disabled">
                            Try adjusting your search terms or check spelling
                        </div>
                    </div>

                    <VList v-else class="pa-0" max-height="400" style="overflow-y: auto;">
                        <!-- Dependencies Section -->
                        <template v-if="getSectionCount('dependencies') > 0">
                            <VListSubheader class="text-primary font-weight-bold">
                                <VIcon icon="mdi-package-variant" size="16" class="me-2" />
                                Dependencies ({{ getSectionCount('dependencies') }})
                            </VListSubheader>
                            <SearchResultDependency
                                v-for="dependency in searchResults.dependencies"
                                :key="`dep-${dependency.uuid}`"
                                :dependency="dependency"
                                :search-term="searchQuery"
                                @select="handleDependencySelect"
                            />
                            <VDivider />
                        </template>

                        <!-- Issues Section -->
                        <template v-if="getSectionCount('issues') > 0">
                            <VListSubheader class="text-error font-weight-bold">
                                <VIcon icon="mdi-shield-alert" size="16" class="me-2" />
                                Issues ({{ getSectionCount('issues') }})
                            </VListSubheader>
                            <SearchResultIssue
                                v-for="issue in searchResults.issues"
                                :key="`issue-${issue.uuid}`"
                                :issue="issue"
                                :search-term="searchQuery"
                                @select="handleIssueSelect"
                            />
                            <VDivider />
                        </template>

                        <!-- Repositories Section -->
                        <template v-if="getSectionCount('repositories') > 0">
                            <VListSubheader class="text-info font-weight-bold">
                                <VIcon icon="mdi-source-repository" size="16" class="me-2" />
                                Repositories ({{ getSectionCount('repositories') }})
                            </VListSubheader>
                            <SearchResultRepository
                                v-for="repository in searchResults.repositories"
                                :key="`repo-${repository.fullName}`"
                                :repository="repository"
                                :search-term="searchQuery"
                                @select="handleRepositorySelect"
                            />
                            <VDivider />
                        </template>

                        <!-- Campaigns Section -->
                        <template v-if="getSectionCount('campaigns') > 0">
                            <VListSubheader class="text-warning font-weight-bold">
                                <VIcon icon="mdi-bullhorn" size="16" class="me-2" />
                                Campaigns ({{ getSectionCount('campaigns') }})
                            </VListSubheader>
                            <SearchResultCampaign
                                v-for="campaign in searchResults.campaigns"
                                :key="`campaign-${campaign.uuid}`"
                                :campaign="campaign"
                                :search-term="searchQuery"
                                @select="handleCampaignSelect"
                            />
                            <VDivider />
                        </template>

                        <!-- Policies Section -->
                        <template v-if="getSectionCount('policies') > 0">
                            <VListSubheader class="text-secondary font-weight-bold">
                                <VIcon icon="mdi-file-certificate" size="16" class="me-2" />
                                Policies ({{ getSectionCount('policies') }})
                            </VListSubheader>
                            <SearchResultPolicy
                                v-for="policy in searchResults.policies"
                                :key="`policy-${policy.uuid}`"
                                :policy="policy"
                                :search-term="searchQuery"
                                @select="handlePolicySelect"
                            />
                            <VDivider />
                        </template>

                        <!-- Artifacts Section -->
                        <template v-if="getSectionCount('artifacts') > 0">
                            <VListSubheader class="text-success font-weight-bold">
                                <VIcon icon="mdi-file-document" size="16" class="me-2" />
                                Artifacts ({{ getSectionCount('artifacts') }})
                            </VListSubheader>
                            <SearchResultArtifact
                                v-for="artifact in searchResults.artifacts"
                                :key="`artifact-${artifact.uuid}`"
                                :artifact="artifact"
                                :search-term="searchQuery"
                                @select="handleArtifactSelect"
                            />
                        </template>

                        <!-- Results Summary -->
                        <VListItem class="bg-surface-variant">
                            <VListItemTitle class="text-center text-caption text-medium-emphasis">
                                Showing {{ totalResults }} results
                            </VListItemTitle>
                        </VListItem>
                    </VList>
                </VCard>
            </div>

            <p class="mb-0 mt-3 text-body-2 text-medium-emphasis">
                {{ props.subtitle }}
            </p>
        </VCardText>
    </VCard>
</template>

<style lang="scss">
.search-header {
  padding: 4rem !important;
  background: linear-gradient(135deg, rgba(var(--v-theme-primary), 0.08), rgba(var(--v-theme-secondary), 0.05));
}

// Search container
.search-container {
  max-width: 600px;
  margin: 0 auto;
}

// Search input
.search-header-input {
  border-radius: 0.5rem !important;
  background-color: rgb(var(--v-theme-surface));
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);

  .v-field__prepend-inner {
    i {
      inset-block-start: 3px !important;
    }
  }

  &:focus-within {
    box-shadow: 0 4px 16px rgba(var(--v-theme-primary), 0.2);
  }
}

// Search results dropdown
.search-results-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  z-index: 1000;
  margin-top: 8px;
  border: 1px solid rgba(var(--v-theme-outline), 0.2);
  backdrop-filter: blur(12px);
  background: rgba(var(--v-theme-surface), 0.95);

  .v-list {
    background: transparent;

    .v-list-subheader {
      background: rgba(var(--v-theme-surface-variant), 0.5);
      border-radius: 4px;
      margin: 4px 8px;
      padding: 8px 12px;
      font-size: 0.75rem;
      letter-spacing: 0.025em;
    }

    .v-list-item {
      border-radius: 8px;
      margin: 2px 8px;
      transition: all 0.2s ease-in-out;

      &:hover {
        background: rgba(var(--v-theme-primary), 0.08);
        transform: translateY(-1px);
        box-shadow: 0 2px 8px rgba(var(--v-theme-primary), 0.1);
      }

      .v-list-item__prepend {
        .v-avatar {
          border: 2px solid rgba(var(--v-theme-outline), 0.1);
        }
      }
    }

    .v-divider {
      margin: 8px 16px;
      opacity: 0.3;
    }
  }
}

@media (max-width: 37.5rem) {
  .search-header {
    padding: 2rem 1rem !important;
  }

  .search-container {
    max-width: 100%;
  }

  .search-header-input {
    font-size: 14px;
  }

  .search-results-dropdown {
    max-height: 300px;
    overflow-y: auto;

    .v-list {
      .v-list-item {
        .v-list-item-title {
          font-size: 0.875rem;
        }

        .v-list-item-subtitle {
          font-size: 0.75rem;
        }
      }
    }
  }
}

// Animation for search results
.search-results-dropdown {
  animation: slideDown 0.2s ease-out;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
