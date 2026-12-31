<script setup lang="ts">
import UserAvatar from '@/components/common/UserAvatar.vue'
import { useGA4 } from '@/shared/ga4-client'
import { accountMenu, isConsoleNavItemActive } from '@/shared/console-nav'
import { mobileProducts } from '@/shared/mobile-products'
import { useVdbAuthStore } from '@/stores/vdb-auth'
import { useCallAccess } from '@/composables/useCallAccess'
import { useDarkChrome } from '@/composables/useDarkChrome'
import { callHref } from '@shared/call/call-access'
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const router = useRouter()
const route = useRoute()
const vdbAuth = useVdbAuthStore()
const ga4 = useGA4()
const { canCall } = useCallAccess()

// The header is always ink: its buttons and menus take the dark theme's gold.
const darkChrome = useDarkChrome()

function isActive(link: string): boolean {
    return route.path === link || route.path.startsWith(link + '/')
}

// Reactive state
const mobileMenuOpen = ref<boolean>(false)
const vdbMenuOpen = ref(false)
const tryVulnetixMenuOpen = ref<boolean>(false)
const closeButton = ref<HTMLButtonElement | null>(null)

// Navigation structure per brand guidelines
interface NavItem { text: string, link: string, external?: boolean }

const nav: NavItem[] = [
    { text: 'Software Factory', link: '/features/software-factory' },
    { text: 'AI features', link: '/features/ai' },
    { text: 'Free tier', link: '/features/community' },
    { text: 'Research Lab', link: '/articles' },
]

// The advisory database is the public source of every record Vulnesis
// publishes as GCVE GNA 110, so it sits with the actions as a GitHub pill.
const advisoryRepo: NavItem = { text: 'Advisory Database', link: 'https://github.com/Vulnesis/advisory-database', external: true }

// ── Account and products inside the full-screen menu ─────────────────────────
// Below 1280px the desktop bar is gone and this menu is the way into the
// consoles. It lists each product with its main pages only
// (src/shared/mobile-products.ts); the product's own sidebar has the rest.

const isAdmin = ref(false)

// Watched rather than read once: the session hydrates from storage
// asynchronously, so a mount-time read would hide the Admin link from an
// administrator about half the time.
watch(() => vdbAuth.isAuthenticated, async signedIn => {
    if (!signedIn) {
        isAdmin.value = false

        return
    }
    isAdmin.value = await vdbAuth.checkVulnetixAdmin()
}, { immediate: true })

const expandedProducts = ref<Record<string, boolean>>({})

function toggleProduct(key: string): void {
    expandedProducts.value = { ...expandedProducts.value, [key]: !expandedProducts.value[key] }
}

function openMobileMenu(): void {
    // Open the product that owns the current page and collapse the rest.
    expandedProducts.value = Object.fromEntries(
        mobileProducts.map(p => [p.key, p.links.some(l => isConsoleNavItemActive(l, route.path))]),
    )
    mobileMenuOpen.value = true
    void nextTick(() => closeButton.value?.focus())
}

function closeMobileMenu(): void {
    mobileMenuOpen.value = false
}

function toggleMobileMenu(): void {
    if (mobileMenuOpen.value) closeMobileMenu()
    else openMobileMenu()
}

function onKeydown(e: KeyboardEvent): void {
    if (e.key === 'Escape') closeMobileMenu()
}

// The menu covers the viewport, so the page behind it must not scroll with it.
watch(mobileMenuOpen, open => {
    if (typeof document === 'undefined') return
    document.body.style.overflow = open ? 'hidden' : ''
    if (open) window.addEventListener('keydown', onKeydown)
    else window.removeEventListener('keydown', onKeydown)
})

// A navigation that isn't a link click (back button, redirect) must still close
// the menu, or the destination page renders underneath it.
watch(() => route.fullPath, closeMobileMenu)

onBeforeUnmount(() => {
    if (typeof document === 'undefined') return
    document.body.style.overflow = ''
    window.removeEventListener('keydown', onKeydown)
})

const navigateToDemo = (): void => {
    ga4.trackInteraction('demo_page_navigated', 'navigation', 'header_cta')
    router.push('/request-a-demo')
}

const vdbSigningOut = ref(false)

// Awaits the round trip that ends the Authentik session before routing,
// navigating first would cancel it and leave the SSO session running.
async function vdbLogout(): Promise<void> {
    if (vdbSigningOut.value) return
    ga4.trackInteraction('vdb_logout', 'authentication', 'header')
    vdbSigningOut.value = true
    try {
        await vdbAuth.signOut()
        vdbMenuOpen.value = false
        closeMobileMenu()
        router.push('/')
    }
    finally {
        vdbSigningOut.value = false
    }
}
</script>

<template>
    <nav
        class="top-navigation"
        :class="darkChrome"
        role="navigation"
        aria-label="Primary"
    >
        <VContainer>
            <div class="nav-content">
                <!-- Logo and Brand -->
                <div class="nav-brand">
                    <RouterLink
                        to="/"
                        class="brand-link"
                        aria-label="Vulnesis Home"
                    >
                        <div class="logo-container">
                            <div class="vulnetix-logo" role="img" aria-label="Vulnesis Logo"></div>
                            <div class="brand-banner" role="img" aria-label="Vulnesis"></div>
                        </div>
                    </RouterLink>
                </div>

                <!-- Main Navigation -->
                <div class="nav-links">
                    <div
                        v-for="item in nav"
                        :key="item.text"
                    >
                        <RouterLink
                            :to="item.link"
                            class="nav-link"
                            :class="{ 'nav-link--active': isActive(item.link) }"
                            @click="ga4.trackInteraction('nav_link_click', 'navigation', item.text)"
                        >
                            {{ item.text }}
                        </RouterLink>
                    </div>
                </div>

                <!-- Auth Actions -->
                <div class="nav-actions">
                    <a
                        :href="advisoryRepo.link"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="nav-repo"
                        @click="ga4.trackInteraction('nav_link_click', 'navigation', advisoryRepo.text)"
                    >
                        <VIcon icon="mdi-github" size="16" />
                        {{ advisoryRepo.text }}
                    </a>
                    <!-- VDB user profile dropdown (authenticated) -->
                    <template v-if="vdbAuth.isAuthenticated">
                        <VMenu v-model="vdbMenuOpen" close-on-content-click location="bottom end">
                            <template #activator="{ props }">
                                <button v-bind="props" class="nav-vdb-btn" aria-label="VDB Account">
                                    <UserAvatar
                                        :email="vdbAuth.account?.name"
                                        :display-name="vdbAuth.account?.displayName"
                                        :size="22"
                                        fallback-icon="mdi-key-variant"
                                        class="nav-vdb-avatar"
                                    />
                                    <span>Account</span>
                                </button>
                            </template>
                            <VList density="compact" nav class="vdb-dropdown">
                                <VListItem to="/resolve/home" prepend-icon="mdi-inbox-outline" @click="ga4.trackInteraction('vdb_dropdown_click', 'navigation', 'home')">
                                    <VListItemTitle>Waiting for you</VListItemTitle>
                                </VListItem>
                                <VListItem to="/resolve/lookup" prepend-icon="mdi-magnify-scan" @click="ga4.trackInteraction('vdb_dropdown_click', 'navigation', 'search_console')">
                                    <VListItemTitle>Lookup</VListItemTitle>
                                </VListItem>
                                <VListItem to="/resolve/scanner-results" prepend-icon="mdi-shield-search" @click="ga4.trackInteraction('vdb_dropdown_click', 'navigation', 'scanner_results')">
                                    <VListItemTitle>Scanner results</VListItemTitle>
                                </VListItem>
                                <VListItem to="/resolve/account" prepend-icon="mdi-account-key" @click="ga4.trackInteraction('vdb_dropdown_click', 'navigation', 'api_key')">
                                    <VListItemTitle>Account</VListItemTitle>
                                </VListItem>
                                <VListItem to="/pricing" prepend-icon="mdi-tag-outline" @click="ga4.trackInteraction('vdb_dropdown_click', 'navigation', 'pricing')">
                                    <VListItemTitle>Pricing</VListItemTitle>
                                </VListItem>
                                <VListItem to="/resolve/logs" prepend-icon="mdi-format-list-bulleted" @click="ga4.trackInteraction('vdb_dropdown_click', 'navigation', 'logs')">
                                    <VListItemTitle>Logs</VListItemTitle>
                                </VListItem>
                                <VListItem to="/resolve/billing" prepend-icon="mdi-credit-card-outline" @click="ga4.trackInteraction('vdb_dropdown_click', 'navigation', 'billing')">
                                    <VListItemTitle>Billing &amp; quota</VListItemTitle>
                                </VListItem>
                                <VDivider class="my-1" />
                                <VListItem prepend-icon="mdi-logout" :disabled="vdbSigningOut" @click="() => void vdbLogout()">
                                    <VListItemTitle>{{ vdbSigningOut ? 'Signing out…' : 'Sign out' }}</VListItemTitle>
                                </VListItem>
                            </VList>
                        </VMenu>
                    </template>

                    <!-- Try Vulnesis dropdown (not authenticated) -->
                    <VMenu
                        v-else
                        v-model="tryVulnetixMenuOpen"
                        close-on-content-click
                        location="bottom end"
                        open-on-hover
                    >
                        <template #activator="{ props }">
                            <VBtn
                                v-bind="props"
                                class="nav-login text-none"
                                variant="flat"
                                size="small"
                                prepend-icon="mdi-rocket-launch-outline"
                                append-icon="mdi-chevron-down"
                            >
                                Try Vulnesis
                            </VBtn>
                        </template>
                        <VList density="compact" nav class="vdb-dropdown">
                            <VListItem to="/resolve/lookup" prepend-icon="mdi-magnify-scan" @click="ga4.trackInteraction('try_vulnetix_click', 'navigation', 'search_console')">
                                <VListItemTitle>Lookup</VListItemTitle>
                            </VListItem>
                            <VListItem to="/pricing" prepend-icon="mdi-tag-outline" @click="ga4.trackInteraction('try_vulnetix_click', 'navigation', 'pricing')">
                                <VListItemTitle>Pricing</VListItemTitle>
                            </VListItem>
                            <VListItem to="/resolve/register" prepend-icon="mdi-key-variant" @click="ga4.trackInteraction('try_vulnetix_click', 'navigation', 'vdb_api_key')">
                                <VListItemTitle>Get a free API key</VListItemTitle>
                            </VListItem>
                            <VListItem to="/resolve/login" prepend-icon="mdi-account-key" @click="ga4.trackInteraction('try_vulnetix_click', 'navigation', 'vdb_account')">
                                <VListItemTitle>Login</VListItemTitle>
                            </VListItem>
                        </VList>
                    </VMenu>
                    <a
                        href="/request-a-demo"
                        class="nav-demo"
                        @click.prevent="navigateToDemo"
                    >
                        Request a demo
                    </a>
                </div>

                <!-- Mobile Menu Button -->
                <VBtn
                    icon
                    variant="text"
                    class="mobile-menu-btn"
                    :aria-label="mobileMenuOpen ? 'Close menu' : 'Open menu'"
                    :aria-expanded="mobileMenuOpen"
                    aria-controls="site-mobile-menu"
                    @click="toggleMobileMenu"
                >
                    <VIcon>{{ mobileMenuOpen ? 'mdi-close' : 'mdi-menu' }}</VIcon>
                </VBtn>
            </div>
        </VContainer>

        <!--
          Teleported to <body> on purpose: .top-navigation carries a
          backdrop-filter, which makes it the containing block for any fixed
          descendant, so a full-viewport panel nested inside it would be
          clipped to the header strip.
        -->
        <Teleport to="body">
            <Transition name="mobile-menu-fade">
                <div
                    v-if="mobileMenuOpen"
                    id="site-mobile-menu"
                    class="mobile-menu-overlay"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Site navigation"
                >
                    <div class="mobile-menu-overlay__bar">
                        <RouterLink
                            to="/"
                            class="mobile-menu-overlay__brand"
                            aria-label="Vulnesis Home"
                            @click="closeMobileMenu"
                        >
                            <span class="mobile-menu-overlay__logo" role="img" aria-hidden="true" />
                            <span class="mobile-menu-overlay__banner" role="img" aria-hidden="true" />
                        </RouterLink>
                        <div class="mobile-menu-overlay__actions">
                            <!-- /call is its own document, so this is a page load; it connects as it loads -->
                            <a
                                v-if="vdbAuth.isAuthenticated && canCall"
                                :href="callHref(true)"
                                class="mobile-menu-overlay__close mobile-menu-overlay__call"
                                aria-label="Call Strix"
                                @click="ga4.trackInteraction('mobile_nav_click', 'navigation', 'Call Strix')"
                            >
                                <VIcon size="22">mdi-phone</VIcon>
                            </a>
                            <button
                                ref="closeButton"
                                type="button"
                                class="mobile-menu-overlay__close"
                                aria-label="Close menu"
                                @click="closeMobileMenu"
                            >
                                <VIcon size="24">mdi-close</VIcon>
                            </button>
                        </div>
                    </div>

                    <div class="mobile-menu-overlay__body">
                        <!-- Account and organisation -->
                        <div
                            v-if="vdbAuth.isAuthenticated"
                            class="mobile-nav-section mobile-nav-section--account"
                        >
                            <div class="mobile-auth-identity">
                                <UserAvatar
                                    :email="vdbAuth.account?.name"
                                    :display-name="vdbAuth.account?.displayName"
                                    :size="32"
                                    fallback-icon="mdi-account"
                                />
                                <div class="mobile-auth-identity-text">
                                    <span class="mobile-nav-section-title">Account</span>
                                    <span class="mobile-auth-identity-email">
                                        {{ vdbAuth.account?.displayName || vdbAuth.account?.name }}
                                    </span>
                                </div>
                            </div>
                            <div class="mobile-account-links">
                                <RouterLink
                                    v-for="item in accountMenu"
                                    :key="item.to"
                                    :to="item.to"
                                    class="mobile-nav-link"
                                    :class="{ 'mobile-nav-link--active': isConsoleNavItemActive(item, route.path) }"
                                    @click="ga4.trackInteraction('mobile_nav_click', 'navigation', item.label); closeMobileMenu()"
                                >
                                    <VIcon size="18">{{ item.icon }}</VIcon>
                                    <span class="mobile-link-title">{{ item.label }}</span>
                                </RouterLink>
                                <RouterLink
                                    to="/resolve/preferences"
                                    class="mobile-nav-link"
                                    :class="{ 'mobile-nav-link--active': isActive('/resolve/preferences') }"
                                    @click="ga4.trackInteraction('mobile_nav_click', 'navigation', 'Preferences'); closeMobileMenu()"
                                >
                                    <VIcon size="18">mdi-tune-variant</VIcon>
                                    <span class="mobile-link-title">Preferences</span>
                                </RouterLink>
                                <RouterLink
                                    v-if="isAdmin"
                                    to="/resolve/admin"
                                    class="mobile-nav-link"
                                    @click="ga4.trackInteraction('mobile_nav_click', 'navigation', 'Admin'); closeMobileMenu()"
                                >
                                    <VIcon size="18">mdi-shield-crown-outline</VIcon>
                                    <span class="mobile-link-title">Admin</span>
                                </RouterLink>
                                <button type="button" class="mobile-nav-link" :disabled="vdbSigningOut" @click="() => void vdbLogout()">
                                    <VIcon size="18">mdi-logout</VIcon>
                                    <span class="mobile-link-title">{{ vdbSigningOut ? 'Signing out…' : 'Sign out' }}</span>
                                </button>
                            </div>
                        </div>

                        <div class="mobile-nav-section">
                            <span class="mobile-nav-section-title">Menu</span>
                            <RouterLink
                                v-for="item in nav"
                                :key="item.text"
                                :to="item.link"
                                class="mobile-nav-link"
                                :class="{ 'mobile-nav-link--active': isActive(item.link) }"
                                @click="ga4.trackInteraction('mobile_nav_click', 'navigation', item.text); closeMobileMenu()"
                            >
                                <span class="mobile-link-title">{{ item.text }}</span>
                            </RouterLink>
                            <a
                                :href="advisoryRepo.link"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="mobile-nav-link"
                                @click="ga4.trackInteraction('mobile_nav_click', 'navigation', advisoryRepo.text); closeMobileMenu()"
                            >
                                <VIcon icon="mdi-github" size="18" />
                                <span class="mobile-link-title">{{ advisoryRepo.text }}</span>
                            </a>
                            <RouterLink
                                v-if="vdbAuth.isAuthenticated"
                                to="/pricing"
                                class="mobile-nav-link"
                                @click="closeMobileMenu"
                            >
                                <span class="mobile-link-title">Pricing</span>
                            </RouterLink>
                        </div>

                        <!-- Products, each with its main pages -->
                        <div
                            v-if="vdbAuth.isAuthenticated"
                            class="mobile-nav-section"
                        >
                            <span class="mobile-nav-section-title">Products</span>
                            <div
                                v-for="product in mobileProducts"
                                :key="product.key"
                                class="mobile-menu-group"
                            >
                                <button
                                    type="button"
                                    class="mobile-menu-group__toggle"
                                    :aria-expanded="!!expandedProducts[product.key]"
                                    :aria-controls="`mobile-product-${product.key}`"
                                    @click="toggleProduct(product.key)"
                                >
                                    <VIcon size="20" class="mobile-menu-group__icon">{{ product.icon }}</VIcon>
                                    <span class="mobile-menu-group__title">{{ product.name }}</span>
                                    <VIcon
                                        icon="mdi-chevron-down"
                                        size="18"
                                        class="mobile-menu-group__chev"
                                        :class="{ 'mobile-menu-group__chev--collapsed': !expandedProducts[product.key] }"
                                    />
                                </button>
                                <div
                                    v-show="expandedProducts[product.key]"
                                    :id="`mobile-product-${product.key}`"
                                    class="mobile-menu-group__items"
                                >
                                    <RouterLink
                                        v-for="item in product.links"
                                        :key="item.to"
                                        :to="item.to"
                                        class="mobile-nav-link"
                                        :class="{ 'mobile-nav-link--active': isConsoleNavItemActive(item, route.path) }"
                                        @click="ga4.trackInteraction('mobile_nav_click', 'navigation', `${product.name}: ${item.label}`); closeMobileMenu()"
                                    >
                                        <VIcon size="18">{{ item.icon }}</VIcon>
                                        <span class="mobile-link-title">{{ item.label }}</span>
                                    </RouterLink>
                                </div>
                            </div>
                        </div>

                        <!-- Signed out -->
                        <div
                            v-else
                            class="mobile-nav-section"
                        >
                            <span class="mobile-nav-section-title">Try Vulnesis</span>
                            <RouterLink to="/resolve/lookup" class="mobile-nav-link" @click="closeMobileMenu">
                                <VIcon size="18">mdi-magnify-scan</VIcon>
                                <span class="mobile-link-title">Lookup</span>
                            </RouterLink>
                            <RouterLink to="/pricing" class="mobile-nav-link" @click="closeMobileMenu">
                                <VIcon size="18">mdi-tag-outline</VIcon>
                                <span class="mobile-link-title">Pricing</span>
                            </RouterLink>
                            <RouterLink to="/resolve/register" class="mobile-nav-link" @click="closeMobileMenu">
                                <VIcon size="18">mdi-key-variant</VIcon>
                                <span class="mobile-link-title">Get a free API key</span>
                            </RouterLink>
                            <RouterLink to="/resolve/login" class="mobile-nav-link" @click="closeMobileMenu">
                                <VIcon size="18">mdi-account-key</VIcon>
                                <span class="mobile-link-title">Login</span>
                            </RouterLink>
                        </div>
                    </div>

                    <div class="mobile-menu-overlay__footer">
                        <VBtn
                            color="primary"
                            class="mobile-demo-btn"
                            block
                            @click="() => { closeMobileMenu(); navigateToDemo() }"
                        >
                            Request a demo
                        </VBtn>
                    </div>
                </div>
            </Transition>
        </Teleport>
    </nav>
</template>

<style lang="scss" scoped>
// Below this width the horizontal bar is replaced by the full-screen menu.
// 1280px (Vuetify `lg`) rather than 960px because iPad Pro portrait (1024px)
// and iPad Air landscape (1180px) both fit the bar only by wrapping the
// two-word items onto a second line.
$nav-bar-min: 1280px;
$nav-bar-max: 1279px;

// Top Navigation
.top-navigation {
    /* Compact sticky header that stays pinned to the top */
    position: sticky;
    top: 0;
    z-index: 1000;

    /* Visuals */
    background: rgba(11, 17, 26, 0.95);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);

    /* Respect safe areas on mobile devices with display cutouts */
    padding-top: env(safe-area-inset-top);

    .nav-content {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0.5rem 0; /* tighter vertical padding for compactness */
        min-height: 56px; /* compact height */
        gap: 0.5rem;

        @media (max-width: 599px) {
            min-height: 48px;
            padding: 0.375rem 0;
        }
    }

    .nav-brand {
        flex-shrink: 0;

        .brand-link {
            text-decoration: none;
        }

        .logo-container {
            display: flex;
            align-items: center;
            gap: 0.9rem;

            .vulnetix-logo {
                flex-shrink: 0;
                width: 60px;
                height: 60px;
                background-color: var(--vx-white);
                -webkit-mask-image: url('/images/vulnesis-logo-white.svg');
                mask-image: url('/images/vulnesis-logo-white.svg');
                -webkit-mask-size: contain;
                mask-size: contain;
                -webkit-mask-repeat: no-repeat;
                mask-repeat: no-repeat;
                -webkit-mask-position: center;
                mask-position: center;

                @media (max-width: 599px) {
                    width: 32px;
                    height: 32px;
                }
            }

            .brand-banner {
                height: 2.8rem;
                width: auto;
                min-width: 175px;
                flex-shrink: 0;
                background-color: var(--vx-white);
                -webkit-mask-image: url('/images/vulnesis-banner-white.svg');
                mask-image: url('/images/vulnesis-banner-white.svg');
                -webkit-mask-size: contain;
                mask-size: contain;
                -webkit-mask-repeat: no-repeat;
                mask-repeat: no-repeat;
                -webkit-mask-position: center left;
                mask-position: center left;
                align-self: end;

                @media (max-width: 599px) {
                    height: 1.8rem;
                    min-width: 145px;
                }
            }
        }
    }

    .nav-links {
        display: none;
        align-items: center;
        gap: 1.25rem; /* tighter spacing */

        @media (min-width: $nav-bar-min) {
            display: flex;
        }

        .nav-link {
            color: rgba(255, 255, 255, 0.85);
            text-decoration: none;
            font-weight: 500;
            font-size: 0.95rem;
            padding: 0.375rem 0;
            transition: color 0.2s ease;
            cursor: pointer;

            /* Two-word items must stay on one line: wrapping is what made the
               bar ragged on tablets before the breakpoint moved. */
            white-space: nowrap;

            &:hover {
                color: var(--vx-white);
            }

            &--active {
                color: var(--vx-white);
                border-bottom: 2px solid var(--vx-mint);
                padding-bottom: calc(0.375rem - 2px);
            }

        }
    }

    .nav-repo {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        padding: 0.3rem 0.85rem;
        border-radius: 999px;
        border: 1px solid var(--vx-mint-40);
        background: var(--vx-mint-08);
        color: var(--vx-mint);
        font-size: 0.875rem;
        font-weight: 500;
        text-decoration: none;
        white-space: nowrap;
        transition: color 0.2s ease, background 0.2s ease;

        &:hover {
            color: var(--vx-ink);
            background: var(--vx-mint);
        }
    }

    .nav-actions {
        display: none;
        align-items: center;
        gap: 0.75rem; /* tighter spacing */

        @media (min-width: $nav-bar-min) {
            display: flex;
        }

        .nav-login {
            min-width: 0;
            font-weight: 700;
            color: var(--vx-ink);
            text-decoration: none;
            padding: 0 1rem;
            border-radius: var(--radius-pill);
            border: 1px solid var(--vx-mint-80);
            background: var(--vx-mint);
            box-shadow: 0 6px 18px rgba(5, 8, 13, 0.18);
            letter-spacing: 0;
            font-size: 0.875rem;
            white-space: nowrap;
            transition:
                background-color var(--motion-fast) var(--ease-brand),
                border-color var(--motion-fast) var(--ease-brand),
                box-shadow var(--motion-fast) var(--ease-brand),
                transform var(--motion-fast) var(--ease-brand);

            &:hover {
                border-color: var(--vx-sand);
                background: var(--vx-sand);
                box-shadow: var(--shadow-pop);
                transform: translateY(-1px);
            }

            :deep(.v-btn__prepend),
            :deep(.v-btn__append) {
                margin-inline: 0 0.35rem;
            }

            :deep(.v-btn__append) {
                margin-inline: 0.25rem 0;
            }
        }

        .nav-vdb-btn {
            display: flex;
            align-items: center;
            gap: 6px;
            font-weight: 500;
            color: var(--vx-white);
            padding: 0.35rem 1.1rem;
            border-radius: 100px;
            border: 1px solid rgba(209, 154, 0, 0.5);
            background: rgba(209, 154, 0, 0.12);
            transition: all 0.2s ease;
            font-size: 0.875rem;
            cursor: pointer;

            &:hover {
                background: rgba(209, 154, 0, 0.2);
                border-color: rgba(209, 154, 0, 0.7);
            }
        }

        .vdb-dropdown {
            min-width: 180px;
        }

        .nav-demo {
            font-weight: 600;
            color: var(--vx-ink);
            text-decoration: none;
            padding: 0.4rem 1.25rem;
            border-radius: 100px;
            background-color: var(--vx-sand);
            transition: all 0.2s ease;
            font-size: 0.9rem;

            /* At 1366px - the narrowest width that still gets the bar - this
               wrapped to two lines and pushed the header out of alignment. */
            white-space: nowrap;

            &:hover {
                background-color: var(--vx-mint);
            }
        }
    }

    .mobile-menu-btn {
        color: var(--vx-white) !important;

        @media (min-width: $nav-bar-min) {
            display: none !important;
        }
    }
}

// ── Full-screen menu ────────────────────────────────────────────────────────
// Teleported to <body>, so it is styled outside .top-navigation.

.mobile-menu-overlay {
    position: fixed;
    inset: 0;
    z-index: 2400;
    display: flex;
    flex-direction: column;
    background: var(--vx-ink-2);
    color: var(--vx-white);

    // Nothing below the bar breakpoint can reach this, but a viewport resized
    // past it while the menu is open should hand the bar back.
    @media (min-width: $nav-bar-min) {
        display: none;
    }
}

// On a tablet the panel is ~1200px wide; left-aligned links across all of it
// read as a sparse column, so the content sits in a centred reading measure.
%menu-measure {
    width: 100%;
    max-width: 760px;
    margin-inline: auto;
}

.mobile-menu-overlay__bar {
    @extend %menu-measure;

    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: calc(0.5rem + env(safe-area-inset-top)) 1rem 0.5rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.mobile-menu-overlay__brand {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    text-decoration: none;
    min-width: 0;
}

.mobile-menu-overlay__logo {
    width: 32px;
    height: 32px;
    flex-shrink: 0;
    background-color: var(--vx-white);
    -webkit-mask: url('/images/vulnesis-logo-white.svg') center / contain no-repeat;
    mask: url('/images/vulnesis-logo-white.svg') center / contain no-repeat;
}

.mobile-menu-overlay__banner {
    height: 1.8rem;
    width: 145px;
    flex-shrink: 0;
    background-color: var(--vx-white);
    -webkit-mask: url('/images/vulnesis-banner-white.svg') center left / contain no-repeat;
    mask: url('/images/vulnesis-banner-white.svg') center left / contain no-repeat;
}

.mobile-menu-overlay__close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    flex-shrink: 0;
    background: none;
    border: 0;
    border-radius: 10px;
    color: var(--vx-white);
    cursor: pointer;

    &:hover {
        background: rgba(255, 255, 255, 0.1);
    }
}

.mobile-menu-overlay__actions {
    display: flex;
    align-items: center;
    gap: 0.25rem;
}

.mobile-menu-overlay__call {
    text-decoration: none;
    color: var(--vx-mint);
}

.mobile-menu-overlay__body {
    @extend %menu-measure;

    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    padding: 0.5rem 1rem 1.5rem;
}

.mobile-menu-overlay__footer {
    flex-shrink: 0;
    padding: 0.75rem 1rem calc(0.75rem + env(safe-area-inset-bottom));
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(5, 8, 13, 0.4);

    .mobile-demo-btn {
        @extend %menu-measure;
    }
}

.mobile-nav-section {
    & + & {
        margin-top: 1.25rem;
        padding-top: 1rem;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
    }
}

.mobile-nav-section-title {
    display: block;
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--vx-sand-amber);
    padding: 0.5rem 0 0.25rem;
}

.mobile-nav-link {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    width: 100%;
    // 44px minimum target: this is the only navigation on touch devices.
    min-height: 44px;
    padding: 0.5rem 0.5rem;
    margin-inline: -0.5rem;
    border: 0;
    border-radius: 8px;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    text-decoration: none;
    cursor: pointer;

    &:hover {
        background: rgba(255, 255, 255, 0.06);
    }

    &--active {
        background: rgba(255, 196, 0, 0.12);

        .mobile-link-title {
            color: var(--vx-mint);
        }
    }

    &:disabled {
        opacity: 0.6;
        cursor: default;
    }

    .mobile-link-title {
        display: block;
        font-weight: 500;
        color: rgba(255, 255, 255, 0.9);
    }
}

.mobile-menu-group {
    & + & {
        border-top: 1px solid rgba(255, 255, 255, 0.05);
    }
}

.mobile-menu-group__toggle {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
    min-height: 44px;
    padding: 0.5rem 0.5rem;
    margin-inline: -0.5rem;
    background: none;
    border: 0;
    border-radius: 8px;
    color: rgba(255, 255, 255, 0.9);
    font: inherit;
    font-weight: 600;
    text-align: left;
    cursor: pointer;

    &:hover {
        background: rgba(255, 255, 255, 0.06);
    }
}

.mobile-menu-group__title {
    flex: 1;
    min-width: 0;
}

.mobile-menu-group__icon {
    flex-shrink: 0;
    opacity: 0.8;
}

.mobile-menu-group__chev {
    flex-shrink: 0;
    opacity: 0.7;
    transition: transform 0.2s ease;
}

.mobile-menu-group__chev--collapsed {
    transform: rotate(-90deg);
}

.mobile-menu-group__items {
    padding-left: 0.75rem;
    padding-bottom: 0.5rem;
    border-left: 1px solid rgba(255, 255, 255, 0.08);
    margin-left: 0.25rem;
}

// Short labels, so two columns keep the account block above the fold.
.mobile-account-links {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 1rem;
}

.mobile-auth-identity {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    padding-block: 0.25rem 0.5rem;

    .mobile-auth-identity-text {
        min-width: 0;

        .mobile-nav-section-title {
            padding: 0;
        }
    }

    .mobile-auth-identity-email {
        display: block;
        font-size: 0.8rem;
        color: rgba(255, 255, 255, 0.75);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
}

.mobile-menu-fade-enter-active,
.mobile-menu-fade-leave-active {
    transition: opacity 0.18s ease;
}

.mobile-menu-fade-enter-from,
.mobile-menu-fade-leave-to {
    opacity: 0;
}
</style>
