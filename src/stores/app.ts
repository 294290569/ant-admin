import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'
import { DEFAULT_SETTINGS, type AppSettings } from '@/config/theme'

const SETTINGS_KEY = 'ant-admin:settings'
const SIDEBAR_KEY = 'ant-admin:sidebar-collapsed'

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<AppSettings>
    const merged = { ...DEFAULT_SETTINGS, ...parsed }
    if (!/^#[0-9a-fA-F]{6}$/.test(merged.primaryColor)) merged.primaryColor = DEFAULT_SETTINGS.primaryColor
    if (!['dark', 'light'].includes(merged.menuTheme)) merged.menuTheme = DEFAULT_SETTINGS.menuTheme
    if (!['card', 'line'].includes(merged.tabsStyle)) merged.tabsStyle = DEFAULT_SETTINGS.tabsStyle
    if (!['small', 'middle', 'large'].includes(merged.componentSize)) {
      merged.componentSize = DEFAULT_SETTINGS.componentSize
    }
    if (!['system', 'pingfang', 'sourceHan', 'mono'].includes(merged.fontFamily)) {
      merged.fontFamily = DEFAULT_SETTINGS.fontFamily
    }
    if (!Number.isFinite(merged.fontSize) || merged.fontSize < 12 || merged.fontSize > 16) {
      merged.fontSize = DEFAULT_SETTINGS.fontSize
    }
    if (!Number.isFinite(merged.borderRadius) || merged.borderRadius < 0 || merged.borderRadius > 16) {
      merged.borderRadius = DEFAULT_SETTINGS.borderRadius
    }
    return merged
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

function loadSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === '1'
  } catch {
    return false
  }
}

export const useAppStore = defineStore('app', () => {
  const settings = reactive<AppSettings>(loadSettings())
  const sidebarCollapsed = ref(loadSidebarCollapsed())
  const mobileSidebarVisible = ref(false)
  const settingsVisible = ref(false)

  function persistSettings(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch {
      // ignore
    }
  }

  function updateSettings(patch: Partial<AppSettings>): void {
    Object.assign(settings, patch)
    persistSettings()
  }

  function resetSettings(): void {
    Object.assign(settings, DEFAULT_SETTINGS)
    persistSettings()
    sidebarCollapsed.value = false
    persistSidebar()
  }

  function persistSidebar(): void {
    try {
      localStorage.setItem(SIDEBAR_KEY, sidebarCollapsed.value ? '1' : '0')
    } catch {
      // ignore
    }
  }

  function toggleSidebar(): void {
    sidebarCollapsed.value = !sidebarCollapsed.value
    persistSidebar()
  }

  function setSidebarCollapsed(value: boolean): void {
    sidebarCollapsed.value = value
    persistSidebar()
  }

  function openSettings(): void {
    settingsVisible.value = true
  }

  function closeSettings(): void {
    settingsVisible.value = false
  }

  return {
    settings,
    sidebarCollapsed,
    mobileSidebarVisible,
    settingsVisible,
    updateSettings,
    resetSettings,
    toggleSidebar,
    setSidebarCollapsed,
    openSettings,
    closeSettings,
  }
})
