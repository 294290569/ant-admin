<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import zhCN from 'ant-design-vue/es/locale/zh_CN'
import { useAppStore } from '@/stores/app'
import { FONT_FAMILY_OPTIONS } from '@/config/theme'

const appStore = useAppStore()

function hexToRgb(hex: string): string {
  const normalized = hex.replace('#', '')
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((char) => char + char)
          .join('')
      : normalized
  const value = Number.parseInt(full, 16)
  if (Number.isNaN(value)) return '22, 119, 255'
  return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`
}

const fontFamily = computed(() => {
  return (
    FONT_FAMILY_OPTIONS.find((item) => item.value === appStore.settings.fontFamily)?.family ||
    FONT_FAMILY_OPTIONS[0].family
  )
})

const themeConfig = computed(() => {
  const settings = appStore.settings
  const rgb = hexToRgb(settings.primaryColor)
  return {
    token: {
      colorPrimary: settings.primaryColor,
      colorInfo: settings.primaryColor,
      colorLink: settings.primaryColor,
      colorLinkHover: settings.primaryColor,
      borderRadius: settings.borderRadius,
      fontSize: settings.fontSize,
      fontFamily: fontFamily.value,
      colorBgLayout: '#f4f6fa',
      colorBgContainer: '#ffffff',
      colorText: '#1f2937',
      colorTextSecondary: '#667085',
      colorTextTertiary: '#98a2b3',
      colorBorder: '#e4e7ec',
      colorBorderSecondary: '#eef1f5',
      colorFillAlter: '#f8fafc',
      controlHeight: 36,
      controlHeightSM: 28,
      controlHeightLG: 44,
      boxShadowSecondary: '0 14px 36px rgba(15, 23, 42, 0.1)',
      wireframe: false,
    },
    components: {
      Button: {
        fontWeight: 500,
        primaryShadow: `0 4px 12px rgba(${rgb}, 0.2)`,
        defaultShadow: '0 1px 2px rgba(16, 24, 40, 0.04)',
      },
      Table: {
        headerBg: '#f8fafc',
        headerColor: '#475467',
        headerSplitColor: 'transparent',
        borderColor: '#eef1f5',
        rowHoverBg: '#f8fbff',
        cellPaddingBlock: 13,
        cellPaddingInline: 16,
        fixedHeaderSortActiveBg: '#f1f5f9',
        bodySortBg: '#f8fbff',
      },
      Card: {
        headerFontSize: 15,
      },
      Modal: {
        titleFontSize: 17,
        contentBg: '#ffffff',
        headerBg: '#ffffff',
      },
      Drawer: {
        paddingLG: 24,
      },
      Segmented: {
        itemSelectedBg: '#ffffff',
        trackBg: '#f1f4f8',
      },
    },
  }
})

watchEffect(() => {
  const settings = appStore.settings
  const root = document.documentElement
  root.style.setProperty('--color-primary', settings.primaryColor)
  root.style.setProperty('--primary-rgb', hexToRgb(settings.primaryColor))
  root.style.setProperty('--app-font-size', `${settings.fontSize}px`)
  root.style.setProperty('--app-font-family', fontFamily.value)
  root.style.setProperty('--app-radius', `${settings.borderRadius}px`)
  root.dataset.menuTheme = settings.menuTheme
  root.dataset.tabsStyle = settings.tabsStyle
  root.dataset.componentSize = settings.componentSize
})
</script>

<template>
  <a-config-provider
    :locale="zhCN"
    :theme="themeConfig"
    :component-size="appStore.settings.componentSize"
  >
    <router-view />
  </a-config-provider>
</template>
