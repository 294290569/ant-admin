<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { useTabsStore } from '@/stores/tabs'
import HeaderBar from './components/HeaderBar.vue'
import SettingsDrawer from './components/SettingsDrawer.vue'
import Sidebar from './components/Sidebar.vue'
import TabsBar from './components/TabsBar.vue'

const route = useRoute()
const appStore = useAppStore()
const tabsStore = useTabsStore()

const MOBILE_BREAKPOINT = 991
const isMobile = ref(false)

const effectiveCollapsed = computed(() => !isMobile.value && appStore.sidebarCollapsed)

function syncViewport(): void {
  const next = window.innerWidth <= MOBILE_BREAKPOINT
  if (next !== isMobile.value) {
    isMobile.value = next
    if (!next) appStore.mobileSidebarVisible = false
  }
}

function handleToggleSidebar(): void {
  if (isMobile.value) {
    appStore.mobileSidebarVisible = !appStore.mobileSidebarVisible
  } else {
    appStore.toggleSidebar()
  }
}

function closeMobileSidebar(): void {
  appStore.mobileSidebarVisible = false
}

watch(
  () => route.fullPath,
  () => {
    appStore.mobileSidebarVisible = false
  },
)

onMounted(() => {
  syncViewport()
  window.addEventListener('resize', syncViewport, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', syncViewport)
})
</script>

<template>
  <div
    class="layout"
    :class="{
      'is-collapsed': effectiveCollapsed,
      'is-mobile-open': appStore.mobileSidebarVisible,
    }"
  >
    <Sidebar :collapsed="effectiveCollapsed" @navigate="closeMobileSidebar" />

    <transition name="overlay">
      <div
        v-if="appStore.mobileSidebarVisible"
        class="layout__overlay"
        aria-hidden="true"
        @click="closeMobileSidebar"
      />
    </transition>

    <div class="layout__main">
      <HeaderBar @toggle-sidebar="handleToggleSidebar" />
      <TabsBar v-if="appStore.settings.showTabs" />
      <main class="layout-content">
        <div class="layout-content__inner">
          <router-view v-slot="{ Component, route: currentRoute }">
            <transition name="page-fade" mode="out-in">
              <component
                :is="Component"
                :key="`${currentRoute.fullPath}-${tabsStore.reloadSeq}`"
              />
            </transition>
          </router-view>
        </div>
      </main>
    </div>

    <SettingsDrawer />
  </div>
</template>

<style scoped lang="less">
.layout {
  position: relative;
  min-height: 100vh;
  background: var(--app-bg, #f4f6fa);
}

.layout__main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 100vh;
  margin-left: var(--sidebar-width);
  transition: margin-left 0.24s cubic-bezier(0.4, 0, 0.2, 1);
}

.layout.is-collapsed .layout__main {
  margin-left: var(--sidebar-collapsed-width);
}

.layout-content {
  position: relative;
  flex: 1;
  padding: 22px 24px 36px;
  background:
    radial-gradient(1100px 380px at 88% -8%, rgba(var(--primary-rgb), 0.055), transparent 64%),
    var(--app-bg, #f4f6fa);
}

.layout-content__inner {
  width: 100%;
  max-width: 1680px;
  margin: 0 auto;
}

.layout__overlay {
  position: fixed;
  inset: 0;
  z-index: 110;
  background: rgba(8, 15, 30, 0.5);
  backdrop-filter: blur(2px);
}

.overlay-enter-active,
.overlay-leave-active {
  transition: opacity 0.24s ease;
}

.overlay-enter-from,
.overlay-leave-to {
  opacity: 0;
}

@media (max-width: 1200px) {
  .layout-content {
    padding: 20px 20px 32px;
  }
}

@media (max-width: 991px) {
  .layout__main {
    margin-left: 0 !important;
  }

  .layout :deep(.sidebar) {
    z-index: 130;
    width: 264px !important;
    transform: translateX(-105%);
  }

  .layout.is-mobile-open :deep(.sidebar) {
    transform: translateX(0);
    box-shadow: 20px 0 56px rgba(2, 8, 23, 0.28);
  }

  .layout-content {
    padding: 16px 14px 28px;
  }
}
</style>
