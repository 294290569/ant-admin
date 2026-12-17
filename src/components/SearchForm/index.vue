<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import dayjs, { type Dayjs } from 'dayjs'
import { DownOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons-vue'
import type { SearchField, SearchFormProps } from './types'

const props = withDefaults(defineProps<SearchFormProps>(), {
  modelValue: () => ({}),
  loading: false,
  collapsed: true,
  visibleCount: undefined,
  searchText: '查询',
  resetText: '重置',
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: Record<string, any>): void
  (e: 'search', value: Record<string, any>): void
  (e: 'reset', value: Record<string, any>): void
  (e: 'toggle', expanded: boolean): void
}>()

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value ?? null)) as T
}

function buildInitial(): Record<string, any> {
  const values = clone(props.modelValue || {}) as Record<string, any>
  props.fields.forEach((field) => {
    if (field.defaultValue !== undefined && values[field.prop] === undefined) {
      values[field.prop] = clone(field.defaultValue)
    }
  })
  return values
}

const initialSnapshot = buildInitial()
const form = reactive<Record<string, any>>(clone(initialSnapshot))
const expanded = ref(!props.collapsed)
const viewportWidth = ref(typeof window === 'undefined' ? 1440 : window.innerWidth)

const enabledFields = computed(() => props.fields.filter((field) => !field.hidden))
const responsiveCount = computed(() => {
  if (viewportWidth.value >= 1100) return 3
  if (viewportWidth.value >= 768) return 2
  return 1
})
const collapsedCount = computed(() =>
  Math.max(1, props.visibleCount ?? responsiveCount.value),
)
const canCollapse = computed(() => enabledFields.value.length > collapsedCount.value)
const displayedFields = computed(() =>
  expanded.value
    ? enabledFields.value
    : enabledFields.value.slice(0, collapsedCount.value),
)

watch(
  form,
  () => {
    emit('update:modelValue', clone(form))
  },
  { deep: true },
)

function onResize(): void {
  viewportWidth.value = window.innerWidth
}

function getRangeValue(field: SearchField): [Dayjs, Dayjs] | undefined {
  const value = form[field.prop]
  if (!Array.isArray(value) || value.length !== 2 || !value[0] || !value[1]) return undefined
  const start = dayjs(value[0])
  const end = dayjs(value[1])
  if (!start.isValid() || !end.isValid()) return undefined
  return [start, end]
}

function handleRangeChange(field: SearchField, dates: [Dayjs, Dayjs] | null): void {
  if (!dates || !dates[0] || !dates[1]) {
    form[field.prop] = undefined
    return
  }
  const format = field.valueFormat || 'YYYY-MM-DD'
  form[field.prop] = [dates[0].format(format), dates[1].format(format)]
}

function getDateValue(field: SearchField): Dayjs | undefined {
  const value = form[field.prop]
  if (!value) return undefined
  const parsed = dayjs(value)
  return parsed.isValid() ? parsed : undefined
}

function handleDateChange(field: SearchField, date: Dayjs | null): void {
  if (!date) {
    form[field.prop] = undefined
    return
  }
  form[field.prop] = date.format(field.valueFormat || 'YYYY-MM-DD')
}

function handleSearch(): void {
  const values = clone(form)
  emit('update:modelValue', values)
  emit('search', values)
}

function handleReset(): void {
  Object.keys(form).forEach((key) => {
    delete form[key]
  })
  Object.assign(form, clone(initialSnapshot))
  expanded.value = false
  emit('toggle', false)
  const values = clone(form)
  emit('update:modelValue', values)
  emit('reset', values)
}

function toggleExpanded(): void {
  if (!canCollapse.value) return
  expanded.value = !expanded.value
  emit('toggle', expanded.value)
}

function getValues(): Record<string, any> {
  return clone(form)
}

onMounted(() => {
  window.addEventListener('resize', onResize, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
})

defineExpose({ search: handleSearch, reset: handleReset, getValues, toggleExpanded })
</script>

<template>
  <div class="search-form" :class="{ 'is-expanded': expanded }" role="search">
    <template v-for="field in displayedFields" :key="field.prop">
      <div class="search-form__field">
        <label class="search-form__label" :for="`search-field-${field.prop}`">
          {{ field.label }}
        </label>

        <slot
          v-if="field.slot && $slots[field.slot]"
          :name="field.slot"
          :field="field"
          :model="form"
          :value="form[field.prop]"
        />

        <a-select
          v-else-if="field.type === 'select'"
          :id="`search-field-${field.prop}`"
          v-bind="field.fieldProps"
          v-model:value="form[field.prop]"
          :options="field.options"
          :placeholder="field.placeholder || `请选择${field.label}`"
          :allow-clear="field.allowClear !== false"
        />

        <a-range-picker
          v-else-if="field.type === 'dateRange'"
          :id="`search-field-${field.prop}`"
          v-bind="field.fieldProps"
          :value="getRangeValue(field)"
          :allow-clear="field.allowClear !== false"
          :placeholder="field.placeholder ? [field.placeholder, field.placeholder] : undefined"
          @update:value="(dates: any) => handleRangeChange(field, dates)"
        />

        <a-date-picker
          v-else-if="field.type === 'date'"
          :id="`search-field-${field.prop}`"
          v-bind="field.fieldProps"
          :value="getDateValue(field)"
          :placeholder="field.placeholder || `请选择${field.label}`"
          :allow-clear="field.allowClear !== false"
          @update:value="(date: any) => handleDateChange(field, date)"
        />

        <a-input-number
          v-else-if="field.type === 'number'"
          :id="`search-field-${field.prop}`"
          v-bind="field.fieldProps"
          v-model:value="form[field.prop]"
          :placeholder="field.placeholder || `请输入${field.label}`"
          class="search-form__number"
        />

        <a-input
          v-else
          :id="`search-field-${field.prop}`"
          v-bind="field.fieldProps"
          v-model:value="form[field.prop]"
          :placeholder="field.placeholder || `请输入${field.label}`"
          :allow-clear="field.allowClear !== false"
          @press-enter="handleSearch"
        />
      </div>
    </template>

    <div class="search-form__actions">
      <a-button type="primary" :loading="loading" @click="handleSearch">
        <template #icon><SearchOutlined /></template>
        {{ searchText }}
      </a-button>
      <a-button @click="handleReset">
        <template #icon><ReloadOutlined /></template>
        {{ resetText }}
      </a-button>
      <a-button
        v-if="canCollapse"
        type="link"
        class="search-form__toggle"
        @click="toggleExpanded"
      >
        {{ expanded ? '收起' : '展开' }}
        <DownOutlined class="search-form__toggle-icon" :class="{ 'is-up': expanded }" />
      </a-button>
    </div>
  </div>
</template>

<style scoped lang="less">
.search-form {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr)) auto;
  grid-template-rows: auto;
  align-items: end;
  gap: 14px 18px;
  padding: 18px 20px;
  background: #fff;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: var(--app-radius-card, 14px);
  box-shadow: var(--app-shadow-card, 0 1px 2px rgba(16, 24, 40, 0.03), 0 6px 20px rgba(15, 23, 42, 0.035));
}

.search-form__field {
  min-width: 0;
}

.search-form__label {
  display: block;
  margin-bottom: 7px;
  color: var(--app-text-secondary, #667085);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.search-form__field :deep(.ant-select),
.search-form__field :deep(.ant-picker),
.search-form__field :deep(.ant-input-number) {
  width: 100%;
}

.search-form__field :deep(.ant-input-affix-wrapper) {
  width: 100%;
}

.search-form__actions {
  grid-column: -2 / -1;
  grid-row: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  justify-self: end;
  white-space: nowrap;
}

.search-form__toggle {
  padding-inline: 4px;
  font-weight: 500;
}

.search-form__toggle-icon {
  margin-left: 3px;
  font-size: 11px;
  transition: transform 0.2s ease;
}

.search-form__toggle-icon.is-up {
  transform: rotate(180deg);
}

@media (max-width: 1099px) {
  .search-form {
    grid-template-columns: repeat(2, minmax(0, 1fr)) auto;
  }
}

@media (max-width: 767px) {
  .search-form {
    grid-template-columns: minmax(0, 1fr);
    padding: 16px;
    gap: 12px;
  }

  .search-form__actions {
    grid-column: 1 / -1;
    grid-row: auto;
    justify-self: stretch;
    justify-content: flex-end;
    flex-wrap: wrap;
  }
}
</style>
