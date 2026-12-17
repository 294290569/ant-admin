<script setup lang="ts">
import { computed } from 'vue'
import { message } from 'ant-design-vue'
import {
  BgColorsOutlined,
  CheckOutlined,
  ControlOutlined,
  FontSizeOutlined,
  LayoutOutlined,
  TagsOutlined,
  UndoOutlined,
} from '@ant-design/icons-vue'
import {
  COMPONENT_SIZE_OPTIONS,
  FONT_FAMILY_OPTIONS,
  FONT_SIZE_OPTIONS,
  THEME_PRESETS,
  type AppSettings,
} from '@/config/theme'
import { useAppStore } from '@/stores/app'
import { useTabsStore } from '@/stores/tabs'

const appStore = useAppStore()
const tabsStore = useTabsStore()
const settings = computed(() => appStore.settings)

const fontOptions = FONT_FAMILY_OPTIONS.map(({ label, value }) => ({ label, value }))
const tabsStyleOptions: Array<{ label: string; value: AppSettings['tabsStyle'] }> = [
  { label: '卡片', value: 'card' },
  { label: '线条', value: 'line' },
]

function update(patch: Partial<AppSettings>): void {
  appStore.updateSettings(patch)
  if ('persistTabs' in patch) tabsStore.syncPersistence()
}

function selectColor(color: string): void {
  update({ primaryColor: color })
}

function onCustomColor(event: Event): void {
  const value = (event.target as HTMLInputElement).value
  if (/^#[0-9a-fA-F]{6}$/.test(value)) update({ primaryColor: value })
}

function onFontFamilyChange(value: unknown): void {
  update({ fontFamily: value as AppSettings['fontFamily'] })
}

function onRadiusChange(value: number | [number, number]): void {
  const next = Array.isArray(value) ? value[0] : value
  update({ borderRadius: next })
}

function resetAll(): void {
  appStore.resetSettings()
  tabsStore.syncPersistence()
  message.success('已恢复默认界面设置')
}
</script>

<template>
  <a-drawer
    :open="appStore.settingsVisible"
    placement="right"
    width="min(408px, 94vw)"
    :body-style="{ padding: '0 24px 24px' }"
    @close="appStore.closeSettings"
  >
    <template #title>
      <div class="settings-title">
        <span class="settings-title__main">界面设置</span>
        <span class="settings-title__badge"><span class="settings-title__dot" /> 实时生效</span>
      </div>
    </template>

    <div class="settings-body">
      <section class="settings-section">
        <div class="settings-section__head">
          <span class="settings-section__icon"><BgColorsOutlined /></span>
          <div>
            <div class="settings-section__title">主题色</div>
            <div class="settings-section__desc">选择品牌主色，按钮、链接与选中态将同步变化</div>
          </div>
        </div>
        <div class="color-swatches">
          <a-tooltip
            v-for="preset in THEME_PRESETS"
            :key="preset.value"
            :title="preset.name"
          >
            <button
              type="button"
              class="color-swatch"
              :class="{ 'is-active': settings.primaryColor.toLowerCase() === preset.value.toLowerCase() }"
              :style="{ '--swatch-color': preset.value }"
              :aria-label="`主题色 ${preset.name}`"
              :aria-pressed="settings.primaryColor.toLowerCase() === preset.value.toLowerCase()"
              @click="selectColor(preset.value)"
            >
              <CheckOutlined v-if="settings.primaryColor.toLowerCase() === preset.value.toLowerCase()" />
            </button>
          </a-tooltip>
        </div>
        <label class="custom-color">
          <span class="custom-color__preview">
            <BgColorsOutlined />
            <input
              type="color"
              class="custom-color__input"
              :value="settings.primaryColor"
              aria-label="自定义主题色"
              @input="onCustomColor"
            />
          </span>
          <span class="custom-color__text">
            <span class="custom-color__label">自定义品牌色</span>
            <span class="custom-color__hex mono">{{ settings.primaryColor.toUpperCase() }}</span>
          </span>
          <span class="custom-color__action">选择颜色</span>
        </label>
      </section>

      <section class="settings-section">
        <div class="settings-section__head">
          <span class="settings-section__icon"><LayoutOutlined /></span>
          <div>
            <div class="settings-section__title">菜单风格</div>
            <div class="settings-section__desc">切换侧边导航的明暗气质</div>
          </div>
        </div>
        <div class="menu-style-grid">
          <button
            type="button"
            class="menu-style-card"
            :class="{ 'is-active': settings.menuTheme === 'dark' }"
            :aria-pressed="settings.menuTheme === 'dark'"
            @click="update({ menuTheme: 'dark' })"
          >
            <span class="menu-style-preview is-dark">
              <span class="preview-side">
                <i class="preview-logo" />
                <i class="preview-line is-active" />
                <i class="preview-line" />
                <i class="preview-line is-short" />
              </span>
              <span class="preview-main">
                <i class="preview-top" />
                <i class="preview-block" />
                <i class="preview-block is-small" />
              </span>
            </span>
            <span class="menu-style-meta">
              <span class="menu-style-name">深色导航</span>
              <span class="menu-style-note">沉稳专注</span>
              <CheckOutlined v-if="settings.menuTheme === 'dark'" class="menu-style-check" />
            </span>
          </button>
          <button
            type="button"
            class="menu-style-card"
            :class="{ 'is-active': settings.menuTheme === 'light' }"
            :aria-pressed="settings.menuTheme === 'light'"
            @click="update({ menuTheme: 'light' })"
          >
            <span class="menu-style-preview is-light">
              <span class="preview-side">
                <i class="preview-logo" />
                <i class="preview-line is-active" />
                <i class="preview-line" />
                <i class="preview-line is-short" />
              </span>
              <span class="preview-main">
                <i class="preview-top" />
                <i class="preview-block" />
                <i class="preview-block is-small" />
              </span>
            </span>
            <span class="menu-style-meta">
              <span class="menu-style-name">浅色导航</span>
              <span class="menu-style-note">清爽通透</span>
              <CheckOutlined v-if="settings.menuTheme === 'light'" class="menu-style-check" />
            </span>
          </button>
        </div>
      </section>

      <section class="settings-section">
        <div class="settings-section__head">
          <span class="settings-section__icon"><TagsOutlined /></span>
          <div>
            <div class="settings-section__title">标签页</div>
            <div class="settings-section__desc">控制多标签导航的展示与留存方式</div>
          </div>
        </div>
        <div class="setting-row">
          <div>
            <div class="setting-row__label">显示多标签页</div>
            <div class="setting-row__desc">在顶部保留已访问页面，方便快速切换</div>
          </div>
          <a-switch
            :checked="settings.showTabs"
            size="small"
            @change="(checked: any) => update({ showTabs: Boolean(checked) })"
          />
        </div>
        <template v-if="settings.showTabs">
          <div class="setting-row">
            <div>
              <div class="setting-row__label">标签页风格</div>
              <div class="setting-row__desc">卡片更醒目，线条更轻量</div>
            </div>
            <div class="switcher">
              <button
                v-for="option in tabsStyleOptions"
                :key="option.value"
                type="button"
                :class="{ 'is-active': settings.tabsStyle === option.value }"
                @click="update({ tabsStyle: option.value })"
              >
                {{ option.label }}
              </button>
            </div>
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-row__label">刷新后保留标签页</div>
              <div class="setting-row__desc">重新打开页面时恢复之前的标签</div>
            </div>
            <a-switch
              :checked="settings.persistTabs"
              size="small"
              @change="(checked: any) => update({ persistTabs: Boolean(checked) })"
            />
          </div>
        </template>
        <div class="setting-row">
          <div>
            <div class="setting-row__label">显示面包屑</div>
            <div class="setting-row__desc">在顶部导航栏展示当前位置路径</div>
          </div>
          <a-switch
            :checked="settings.showBreadcrumb"
            size="small"
            @change="(checked: any) => update({ showBreadcrumb: Boolean(checked) })"
          />
        </div>
      </section>

      <section class="settings-section">
        <div class="settings-section__head">
          <span class="settings-section__icon"><FontSizeOutlined /></span>
          <div>
            <div class="settings-section__title">字体与控件</div>
            <div class="settings-section__desc">调整全局字号、字体及按钮等控件尺寸</div>
          </div>
        </div>
        <div class="setting-row is-stack">
          <div class="setting-row__top">
            <div class="setting-row__label">界面字号</div>
            <span class="setting-value mono">{{ settings.fontSize }} px</span>
          </div>
          <div class="size-options">
            <button
              v-for="size in FONT_SIZE_OPTIONS"
              :key="size"
              type="button"
              class="size-option"
              :class="{ 'is-active': settings.fontSize === size }"
              @click="update({ fontSize: size })"
            >
              <span :style="{ fontSize: `${Math.max(size - 2, 11)}px` }">A</span>
              <span>{{ size }}</span>
            </button>
          </div>
        </div>
        <div class="setting-row is-stack">
          <div>
            <div class="setting-row__label">界面字体</div>
            <div class="setting-row__desc">选择系统字体栈，无需加载外部字体文件</div>
          </div>
          <a-select
            :value="settings.fontFamily"
            :options="fontOptions"
            class="full-select"
            @change="onFontFamilyChange"
          />
        </div>
        <div class="setting-row">
          <div>
            <div class="setting-row__label">按钮与控件尺寸</div>
            <div class="setting-row__desc">同时作用于输入框、下拉框与表格密度</div>
          </div>
          <div class="switcher">
            <button
              v-for="option in COMPONENT_SIZE_OPTIONS"
              :key="option.value"
              type="button"
              :class="{ 'is-active': settings.componentSize === option.value }"
              @click="update({ componentSize: option.value })"
            >
              {{ option.label }}
            </button>
          </div>
        </div>
        <div class="setting-row is-stack">
          <div class="setting-row__top">
            <div class="setting-row__label">元素圆角</div>
            <span class="setting-value mono">{{ settings.borderRadius }} px</span>
          </div>
          <a-slider
            :value="settings.borderRadius"
            :min="2"
            :max="14"
            :step="2"
            :tooltip="{ formatter: (value: any) => `${value}px` }"
            @change="onRadiusChange"
          />
        </div>
      </section>

      <section class="settings-section">
        <div class="settings-section__head">
          <span class="settings-section__icon"><ControlOutlined /></span>
          <div>
            <div class="settings-section__title">效果预览</div>
            <div class="settings-section__desc">以下元素会随当前配置即时变化</div>
          </div>
        </div>
        <div class="settings-preview">
          <div class="settings-preview__row">
            <a-button type="primary">主要按钮</a-button>
            <a-button>默认按钮</a-button>
            <a-button type="dashed">虚线按钮</a-button>
          </div>
          <div class="settings-preview__row">
            <a-input placeholder="请输入内容…" style="flex: 1" />
            <a-tag color="processing">运行中</a-tag>
          </div>
          <div class="settings-preview__note">
            <span class="settings-preview__dot" /> 字体 {{ settings.fontSize }}px · 圆角 {{ settings.borderRadius }}px
            · {{ settings.componentSize === 'small' ? '紧凑' : settings.componentSize === 'large' ? '宽松' : '标准' }}控件
          </div>
        </div>
      </section>

      <div class="settings-footer">
        <a-button block @click="resetAll">
          <template #icon><UndoOutlined /></template>
          恢复默认设置
        </a-button>
        <p class="settings-footer__tip">所有配置会自动保存在当前浏览器，无需手动保存</p>
      </div>
    </div>
  </a-drawer>
</template>

<style scoped lang="less">
.settings-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.settings-title__main {
  color: var(--app-text-strong, #101828);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.015em;
}

.settings-title__badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  color: #15803d;
  font-size: 10.5px;
  font-weight: 600;
  line-height: 18px;
  background: #ecfdf3;
  border-radius: 999px;
}

.settings-title__dot {
  width: 5px;
  height: 5px;
  background: #22c55e;
  border-radius: 50%;
}

.settings-body {
  padding-top: 6px;
}

.settings-section {
  padding: 18px 0 20px;
  border-bottom: 1px dashed var(--app-border-light, #eef1f5);
}

.settings-section:first-child {
  padding-top: 10px;
}

.settings-section__head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 14px;
}

.settings-section__icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  margin-top: -1px;
  color: var(--color-primary, #1677ff);
  font-size: 14px;
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.08);
  border-radius: 8px;
}

.settings-section__title {
  color: var(--app-text-strong, #101828);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.45;
}

.settings-section__desc {
  margin-top: 1px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
  line-height: 1.5;
}

.color-swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 2px 2px 12px;
}

.color-swatch {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  color: #fff;
  font-size: 12px;
  background: var(--swatch-color);
  border: 2px solid #fff;
  border-radius: 50%;
  box-shadow: 0 0 0 1px rgba(16, 24, 40, 0.1);
  cursor: pointer;
  transition:
    transform 0.16s ease,
    box-shadow 0.16s ease;
}

.color-swatch:hover {
  transform: translateY(-2px) scale(1.04);
}

.color-swatch.is-active {
  box-shadow:
    0 0 0 2px #fff,
    0 0 0 4px var(--swatch-color);
}

.custom-color {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 11px;
  background: #f8fafc;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 10px;
  cursor: pointer;
  transition: border-color 0.16s ease;
}

.custom-color:hover {
  border-color: color-mix(in srgb, var(--color-primary, #1677ff) 32%, #fff);
}

.custom-color__preview {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  overflow: hidden;
  color: #fff;
  font-size: 14px;
  background: var(--color-primary, #1677ff);
  border-radius: 8px;
}

.custom-color__input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.custom-color__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
}

.custom-color__label {
  color: #344054;
  font-size: 12.5px;
  font-weight: 600;
}

.custom-color__hex {
  color: #98a2b3;
  font-size: 10.5px;
  letter-spacing: 0.03em;
}

.custom-color__action {
  color: var(--color-primary, #1677ff);
  font-size: 12px;
  font-weight: 500;
}

.menu-style-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.menu-style-card {
  padding: 8px;
  text-align: left;
  background: #fff;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 12px;
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    box-shadow 0.16s ease,
    transform 0.16s ease;
}

.menu-style-card:hover {
  border-color: color-mix(in srgb, var(--color-primary, #1677ff) 35%, #fff);
  transform: translateY(-1px);
}

.menu-style-card.is-active {
  border-color: var(--color-primary, #1677ff);
  box-shadow: 0 0 0 2px rgba(var(--primary-rgb, 22, 119, 255), 0.12);
}

.menu-style-preview {
  display: flex;
  width: 100%;
  height: 74px;
  overflow: hidden;
  border-radius: 8px;
}

.menu-style-preview.is-dark {
  background: #f4f6fa;
}

.menu-style-preview.is-light {
  background: #f4f6fa;
}

.preview-side {
  display: flex;
  flex: 0 0 32%;
  flex-direction: column;
  gap: 5px;
  padding: 8px 5px;
  background: #0b1425;
}

.menu-style-preview.is-light .preview-side {
  background: #fff;
  border-right: 1px solid #eef1f5;
}

.preview-logo {
  display: block;
  width: 12px;
  height: 12px;
  margin-bottom: 2px;
  background: linear-gradient(135deg, #3b8dff, #0c5fe6);
  border-radius: 4px;
}

.preview-line {
  display: block;
  width: 100%;
  height: 4px;
  background: rgba(255, 255, 255, 0.13);
  border-radius: 2px;
}

.menu-style-preview.is-light .preview-line {
  background: #e8edf3;
}

.preview-line.is-active {
  background: var(--color-primary, #1677ff);
  opacity: 0.92;
}

.preview-line.is-short {
  width: 68%;
}

.preview-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
}

.preview-top {
  display: block;
  width: 100%;
  height: 7px;
  background: #fff;
  border-radius: 3px;
}

.preview-block {
  display: block;
  width: 100%;
  height: 17px;
  background: #fff;
  border-radius: 4px;
}

.preview-block.is-small {
  width: 62%;
  height: 12px;
  background: color-mix(in srgb, var(--color-primary, #1677ff) 12%, #fff);
}

.menu-style-meta {
  position: relative;
  display: flex;
  align-items: baseline;
  gap: 6px;
  padding: 8px 3px 2px;
}

.menu-style-name {
  color: var(--app-text, #1f2937);
  font-size: 12.5px;
  font-weight: 600;
}

.menu-style-note {
  color: #98a2b3;
  font-size: 10.5px;
}

.menu-style-check {
  position: absolute;
  top: 9px;
  right: 3px;
  color: var(--color-primary, #1677ff);
  font-size: 11px;
}

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 9px 0;
}

.setting-row + .setting-row {
  border-top: 1px solid #f7f8fa;
}

.setting-row.is-stack {
  flex-direction: column;
  align-items: stretch;
  gap: 9px;
}

.setting-row__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.setting-row__label {
  color: #344054;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.5;
}

.setting-row__desc {
  margin-top: 1px;
  color: #98a2b3;
  font-size: 11.5px;
  line-height: 1.5;
}

.setting-value {
  color: var(--color-primary, #1677ff);
  font-size: 11.5px;
  font-weight: 600;
}

.switcher {
  display: inline-flex;
  flex: 0 0 auto;
  gap: 2px;
  padding: 3px;
  background: #f2f4f8;
  border-radius: 9px;
}

.switcher button {
  min-width: 42px;
  height: 26px;
  padding: 0 9px;
  color: #667085;
  font-size: 11.5px;
  font-weight: 500;
  background: transparent;
  border: 0;
  border-radius: 7px;
  cursor: pointer;
  transition:
    color 0.16s ease,
    background-color 0.16s ease,
    box-shadow 0.16s ease;
}

.switcher button:hover {
  color: #344054;
}

.switcher button.is-active {
  color: var(--color-primary, #1677ff);
  font-weight: 600;
  background: #fff;
  box-shadow: 0 1px 3px rgba(16, 24, 40, 0.1);
}

.size-options {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px;
}

.size-option {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 5px;
  height: 34px;
  padding: 0 4px;
  color: #667085;
  font-size: 11px;
  background: #f8fafc;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.16s ease;
}

.size-option span:first-child {
  font-weight: 600;
}

.size-option:hover {
  color: #344054;
  border-color: #d5dce6;
}

.size-option.is-active {
  color: var(--color-primary, #1677ff);
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.075);
  border-color: color-mix(in srgb, var(--color-primary, #1677ff) 36%, #fff);
  font-weight: 600;
}

.full-select {
  width: 100%;
}

.settings-preview {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  background:
    radial-gradient(360px 160px at 100% 0%, rgba(var(--primary-rgb, 22, 119, 255), 0.06), transparent 70%),
    #f8fafc;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 12px;
}

.settings-preview__row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.settings-preview__note {
  display: flex;
  align-items: center;
  gap: 5px;
  color: #98a2b3;
  font-size: 11px;
}

.settings-preview__dot {
  width: 5px;
  height: 5px;
  background: var(--color-primary, #1677ff);
  border-radius: 50%;
}

.settings-footer {
  padding-top: 18px;
}

.settings-footer__tip {
  margin: 9px 0 0;
  color: #98a2b3;
  font-size: 11px;
  line-height: 1.5;
  text-align: center;
}
</style>
