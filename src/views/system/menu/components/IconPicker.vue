<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { DownOutlined, SearchOutlined } from '@ant-design/icons-vue'
import { menuIconOptions } from '@/config/icons'
import type { MenuType } from '@/types'
import { getIconLabel, resolveMenuIcon } from '../meta'

/**
 * 菜单图标选择器：
 * - 图标来源为全局菜单图标注册表 menuIconMap（通过 menuIconOptions 枚举）；
 * - 触发器实时预览当前图标，弹层支持搜索、网格选择与当前值回显。
 */
const props = withDefaults(
  defineProps<{
    modelValue?: string
    type?: MenuType
    disabled?: boolean
  }>(),
  {
    modelValue: '',
    type: 'menu',
    disabled: false,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const open = ref(false)
const keyword = ref('')

const options = menuIconOptions.map((item) => ({
  ...item,
  icon: resolveMenuIcon(item.value),
}))

const filteredOptions = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return options
  return options.filter(
    (item) =>
      item.value.toLowerCase().includes(kw) || item.label.toLowerCase().includes(kw),
  )
})

const currentIcon = computed(() => resolveMenuIcon(props.modelValue, props.type))
const currentLabel = computed(() => {
  if (!props.modelValue) return '请选择菜单图标'
  return getIconLabel(props.modelValue) || props.modelValue
})

watch(open, (value) => {
  if (value) keyword.value = ''
})

function selectIcon(name: string): void {
  emit('update:modelValue', name)
  open.value = false
}
</script>

<template>
  <a-popover
    v-model:open="open"
    trigger="click"
    placement="bottomLeft"
    :disabled="disabled"
  >
    <template #content>
      <div class="icon-picker__panel">
        <a-input
          v-model:value="keyword"
          size="small"
          allow-clear
          placeholder="搜索图标名称，例如 Setting"
          class="icon-picker__search"
        >
          <template #prefix><SearchOutlined /></template>
        </a-input>

        <div
          v-if="filteredOptions.length"
          class="icon-picker__grid"
          role="listbox"
          aria-label="菜单图标列表"
        >
          <a-tooltip
            v-for="item in filteredOptions"
            :key="item.value"
            :title="item.value"
            placement="top"
            :mouse-enter-delay="0.2"
          >
            <button
              type="button"
              class="icon-picker__cell"
              :class="{ 'is-active': item.value === modelValue }"
              role="option"
              :aria-selected="item.value === modelValue"
              :aria-label="item.value"
              @click="selectIcon(item.value)"
            >
              <component :is="item.icon" />
            </button>
          </a-tooltip>
        </div>

        <div v-else class="icon-picker__empty">
          <SearchOutlined />
          <span>未找到匹配的图标，请尝试其他关键词</span>
        </div>

        <div class="icon-picker__footer">
          <span class="icon-picker__current">
            <component :is="currentIcon" />
            <span class="icon-picker__current-name">{{ modelValue || '未选择图标' }}</span>
          </span>
          <span class="icon-picker__count">{{ filteredOptions.length }} / {{ options.length }}</span>
        </div>
      </div>
    </template>

    <button
      type="button"
      class="icon-picker__trigger"
      :class="{ 'is-open': open, 'is-disabled': disabled }"
      :disabled="disabled"
      :aria-expanded="open"
      aria-haspopup="listbox"
    >
      <span class="icon-picker__preview"><component :is="currentIcon" /></span>
      <span class="icon-picker__label">{{ currentLabel }}</span>
      <DownOutlined class="icon-picker__arrow" :class="{ 'is-open': open }" />
    </button>
  </a-popover>
</template>

<style scoped lang="less">
.icon-picker__trigger {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  height: 36px;
  padding: 0 11px 0 5px;
  color: var(--app-text, #1f2937);
  font-size: 14px;
  line-height: 1;
  text-align: left;
  background: var(--app-surface, #fff);
  border: 1px solid var(--app-border, #e4e7ec);
  border-radius: var(--app-radius, 8px);
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease,
    background-color 0.18s ease;
}

.icon-picker__trigger:hover,
.icon-picker__trigger.is-open {
  border-color: var(--color-primary, #1677ff);
}

.icon-picker__trigger.is-open,
.icon-picker__trigger:focus-visible {
  box-shadow: 0 0 0 2px rgba(var(--primary-rgb, 22, 119, 255), 0.12);
  outline: none;
}

.icon-picker__trigger.is-disabled {
  color: var(--app-text-tertiary, #98a2b3);
  background: #f5f5f5;
  cursor: not-allowed;
}

.icon-picker__preview {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 26px;
  height: 26px;
  color: var(--color-primary, #1677ff);
  font-size: 16px;
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.08);
  border-radius: 7px;
}

.icon-picker__label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--app-text, #1f2937);
  font-size: 13.5px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.icon-picker__arrow {
  flex: 0 0 auto;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11px;
  transition: transform 0.2s ease;
}

.icon-picker__arrow.is-open {
  transform: rotate(180deg);
}

.icon-picker__panel {
  width: 308px;
}

.icon-picker__search {
  margin-bottom: 10px;
}

.icon-picker__grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 6px;
  max-height: 232px;
  padding: 2px 4px 2px 2px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.icon-picker__cell {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 40px;
  padding: 0;
  color: var(--app-text-secondary, #667085);
  font-size: 18px;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 9px;
  cursor: pointer;
  transition:
    color 0.16s ease,
    background-color 0.16s ease,
    border-color 0.16s ease,
    transform 0.16s ease;
}

.icon-picker__cell:hover {
  color: var(--color-primary, #1677ff);
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.07);
  border-color: rgba(var(--primary-rgb, 22, 119, 255), 0.16);
}

.icon-picker__cell:active {
  transform: scale(0.94);
}

.icon-picker__cell:focus-visible {
  outline: 2px solid rgba(var(--primary-rgb, 22, 119, 255), 0.4);
  outline-offset: 1px;
}

.icon-picker__cell.is-active {
  color: var(--color-primary, #1677ff);
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.1);
  border-color: var(--color-primary, #1677ff);
}

.icon-picker__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 132px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12.5px;
}

.icon-picker__empty :deep(.anticon) {
  font-size: 22px;
  opacity: 0.6;
}

.icon-picker__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
  padding-top: 9px;
  color: var(--app-text-secondary, #667085);
  font-size: 12px;
  border-top: 1px dashed var(--app-border-light, #eef1f5);
}

.icon-picker__current {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  color: var(--app-text, #1f2937);
}

.icon-picker__current-name {
  overflow: hidden;
  font-family: 'SFMono-Regular', 'JetBrains Mono', Menlo, Consolas, monospace;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.icon-picker__count {
  flex: 0 0 auto;
  color: var(--app-text-tertiary, #98a2b3);
  font-variant-numeric: tabular-nums;
}
</style>
