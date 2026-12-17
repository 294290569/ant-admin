<script setup lang="ts">
import { computed } from 'vue'
import { ORDER_STATUS_META, type OrderStatusMeta } from '@/config/order'
import type { OrderStatus } from '@/types'

const props = withDefaults(
  defineProps<{
    status: OrderStatus
    size?: 'default' | 'large'
    dot?: boolean
  }>(),
  { size: 'default', dot: true },
)

const FALLBACK_META: OrderStatusMeta = {
  label: '未知状态',
  color: '#667085',
  bg: '#f2f4f7',
  step: -1,
}

const meta = computed<OrderStatusMeta>(() => ORDER_STATUS_META[props.status] ?? FALLBACK_META)

const tagStyle = computed(() => ({
  color: meta.value.color,
  backgroundColor: meta.value.bg,
  borderColor: `${meta.value.color}33`,
}))

const label = computed(() => ORDER_STATUS_META[props.status]?.label ?? String(props.status || '未知状态'))
</script>

<template>
  <span class="status-tag" :class="[`status-tag--${size}`, `status-tag--${status}`]" :style="tagStyle">
    <span
      v-if="dot"
      class="status-tag__dot"
      :style="{ backgroundColor: meta.color }"
      aria-hidden="true"
    />
    <span class="status-tag__label">{{ label }}</span>
  </span>
</template>

<style scoped lang="less">
.status-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  padding: 2px 9px 2px 8px;
  border: 1px solid transparent;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.55;
  letter-spacing: 0.005em;
  white-space: nowrap;
  vertical-align: middle;
}

.status-tag__dot {
  flex: 0 0 auto;
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.status-tag__label {
  overflow: hidden;
  text-overflow: ellipsis;
}

.status-tag--large {
  gap: 7px;
  padding: 5px 13px 5px 11px;
  font-size: 13.5px;
  line-height: 1.5;
}

.status-tag--large .status-tag__dot {
  width: 7px;
  height: 7px;
}
</style>
