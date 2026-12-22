<script setup lang="ts">
import { avatarText } from '@core/utils/formatters'
import { useDisplay } from 'vuetify'

interface Notification {
    notificationId?: string;
    id?: string;
    title: string;
    subtitle?: string;
    color?: string;
    img?: string;
    icon?: string;
    text?: string;
    time?: string;
}

const props = withDefaults(defineProps<{
    notifications: Notification[];
    badgeProps?: any;
    location?: 'top' | 'bottom' | 'start' | 'end' | 'top start' | 'top end' | 'bottom start' | 'bottom end';
}>(), {
    location: 'bottom end',
})

const emit = defineEmits<{
    'click:readAllNotifications': [];
    'dismissNotification': [id: string];
}>()

const { lgAndUp, mdAndUp, smAndDown } = useDisplay()

const notificationWidth = computed(() => {
    if (smAndDown.value) {
        // Small screens (mobile): full width
        return '100vw'
    } else if (mdAndUp.value && !lgAndUp.value) {
        // Medium screens: 50% of viewport width
        return '50vw'
    } else {
        // Large screens: 30% of viewport width, minimum 380px
        return 'max(30vw, 380px)'
    }
})
</script>

<template>
    <VBadge
        :model-value="!!props.badgeProps"
        v-bind="props.badgeProps"
    >
        <VBtn
            icon
            variant="text"
            color="default"
            size="small"
        >
            <VBadge
                :model-value="!!props.notifications.length"
                color="error"
                :content="props.notifications.length"
            >
                <VIcon
                    icon="tabler-bell"
                    size="24"
                />
            </VBadge>

            <VMenu
                activator="parent"
                :width="notificationWidth"
                :location="props.location"
                offset="14px"
                class="notification-menu"
            >
                <VList class="py-0">
                    <!-- 👉 Header -->
                    <VListItem
                        title="Notifications"
                        class="notification-section"
                        height="48px"
                    >
                        <template #append>
                            <VChip
                                v-if="props.notifications.length"
                                color="primary"
                                size="small"
                            >
                                {{ props.notifications.length }} New
                            </VChip>
                        </template>
                    </VListItem>

                    <VDivider />

                    <!-- 👉 Notifications list -->
                    <template v-if="!props.notifications.length">
                        <VEmptyState icon="$success">
                            <template v-slot:media>
                                <VIcon color="surface-variant"></VIcon>
                            </template>

                            <template v-slot:headline>
                                <div class="text-h4">
                                    All Done For Now!
                                </div>
                            </template>

                            <template v-slot:title>
                                <div class="text-h6">
                                    You're all caught up.
                                </div>
                            </template>
                        </VEmptyState>
                    </template>
                    <template
                        v-else
                        v-for="notification in props.notifications"
                        :key="notification.notificationId || notification.title"
                    >
                        <VListItem
                            :title="notification.title"
                            :subtitle="notification.subtitle"
                            link
                            lines="two"
                            min-height="66px"
                            class="notification-item"
                        >
                            <!-- Slot: Prepend -->
                            <!-- Handles Avatar: Image, Icon, Text -->
                            <template #prepend>
                                <VListItemAction start>
                                    <VAvatar
                                        :color="notification.color || 'primary'"
                                        :image="notification.img || undefined"
                                        :icon="notification.icon || undefined"
                                        size="40"
                                        variant="tonal"
                                    >
                                        <span v-if="notification.text">{{ avatarText(notification.text) }}</span>
                                    </VAvatar>
                                </VListItemAction>
                            </template>
                            <!-- Slot: Append -->
                            <template #append>
                                <div class="d-flex align-center gap-2">
                                    <small class="whitespace-no-wrap text-medium-emphasis">{{ notification.time }}</small>
                                    <VBtn
                                        icon="tabler-x"
                                        size="x-small"
                                        variant="text"
                                        color="default"
                                        @click.stop="$emit('dismissNotification', notification.notificationId || notification.id)"
                                    />
                                </div>
                            </template>
                        </VListItem>
                        <VDivider />
                    </template>

                    <!-- 👉 Footer -->
                    <VListItem class="notification-section">
                        <VBtn
                            block
                            @click="$emit('click:readAllNotifications')"
                        >
                            READ ALL NOTIFICATIONS
                        </VBtn>
                    </VListItem>
                </VList>
            </VMenu>
        </VBtn>
    </VBadge>
</template>

<style lang="scss" scoped>
.notification-section {
    padding: 14px !important;
}

.notification-menu {
    :deep(.v-list) {
        max-height: 80vh;
        overflow-y: auto;
    }
    
    // Mobile-specific styles
    @media (max-width: 600px) {
        :deep(.v-overlay__content) {
            margin: 0 !important;
            max-width: 100vw !important;
            width: 100vw !important;
            height: 100vh !important;
            border-radius: 0 !important;
        }
        
        :deep(.v-list) {
            max-height: calc(100vh - 100px);
        }
    }
    
    // Tablet styles
    @media (min-width: 601px) and (max-width: 1280px) {
        :deep(.v-overlay__content) {
            max-width: 50vw !important;
            width: 50vw !important;
        }
    }
    
    // Desktop styles
    @media (min-width: 1281px) {
        :deep(.v-overlay__content) {
            max-width: 30vw !important;
            width: max(30vw, 380px) !important;
        }
    }
}

// Ensure notification items have proper spacing for longer content
:deep(.v-list-item__content) {
    overflow: visible !important;
}

:deep(.v-list-item-title) {
    white-space: normal !important;
    overflow: visible !important;
    text-overflow: initial !important;
}

:deep(.v-list-item-subtitle) {
    white-space: normal !important;
    overflow: visible !important;
    text-overflow: initial !important;
}
</style>
