<script setup lang="ts">
import { computed } from 'vue'
import { ORDER_CHANNEL_MAP } from '@/config/order'
import type { OrderChannel } from '@/types'

const props = defineProps<{
  channel: OrderChannel
}>()

const meta = computed(() => {
  const hit = ORDER_CHANNEL_MAP[props.channel]
  return {
    label: hit?.label ?? (props.channel ? String(props.channel) : '未知渠道'),
    color: hit?.color ?? '#667085',
  }
})

const badgeStyle = computed(() => ({
  color: meta.value.color,
  backgroundColor: `${meta.value.color}0d`,
  borderColor: `${meta.value.color}24`,
}))
</script>

<template>
  <span class="channel-badge" :style="badgeStyle">
    <span
      class="channel-badge__dot"
      :style="{ backgroundColor: meta.color }"
      aria-hidden="true"
    />
    <span class="channel-badge__label">{{ meta.label }}</span>
  </span>
</template>

<style scoped lang="less">
.channel-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  padding: 2px 9px 2px 8px;
  border: 1px solid transparent;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.55;
  white-space: nowrap;
  vertical-align: middle;
}

.channel-badge__dot {
  flex: 0 0 auto;
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.channel-badge__label {
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
