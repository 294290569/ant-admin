<script setup lang="ts">
import { computed } from 'vue'
import type { TablePaginationProps } from './types'

const props = withDefaults(defineProps<TablePaginationProps>(), {
  pageSizeOptions: () => ['10', '20', '50', '100'],
  showQuickJumper: true,
  selectedCount: 0,
})

const emit = defineEmits<{
  (e: 'change', page: number, pageSize: number): void
}>()

const showPagination = computed(() => props.total > 0)

function handleChange(page: number, pageSize: number): void {
  emit('change', page, pageSize)
}
</script>

<template>
  <div class="table-pagination">
    <div class="table-pagination__summary">
      共 <strong>{{ total }}</strong> 条记录
      <span v-if="selectedCount > 0" class="table-pagination__selected">
        · 已选 <strong>{{ selectedCount }}</strong> 项
      </span>
    </div>
    <a-pagination
      v-if="showPagination"
      :current="current"
      :page-size="pageSize"
      :total="total"
      :page-size-options="pageSizeOptions"
      :show-quick-jumper="showQuickJumper"
      show-size-changer
      @change="handleChange"
    />
  </div>
</template>

<style scoped lang="less">
.table-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 16px;
  padding: 14px 20px;
  border-top: 1px solid var(--app-border-light, #eef1f5);
  background: #fff;
}

.table-pagination__summary {
  color: var(--app-text-secondary, #667085);
  font-size: 13px;
  white-space: nowrap;
}

.table-pagination__summary strong {
  margin: 0 2px;
  color: var(--app-text, #1f2937);
  font-weight: 600;
}

.table-pagination__selected {
  color: var(--color-primary, #1677ff);
}

.table-pagination :deep(.ant-pagination) {
  margin: 0;
}
</style>
