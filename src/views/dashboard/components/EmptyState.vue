<script setup lang="ts">
import { InboxOutlined } from '@ant-design/icons-vue'

withDefaults(
  defineProps<{
    title?: string
    description?: string
    compact?: boolean
  }>(),
  {
    title: '暂无数据',
    description: '',
    compact: false,
  },
)
</script>

<template>
  <div class="empty-state" :class="{ 'empty-state--compact': compact }" role="status">
    <span class="empty-state__icon" aria-hidden="true">
      <InboxOutlined />
    </span>
    <p class="empty-state__title">{{ title }}</p>
    <p v-if="description" class="empty-state__desc">{{ description }}</p>
  </div>
</template>

<style scoped lang="less">
.empty-state {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 100%;
  min-height: 180px;
  padding: 24px 12px;
  text-align: center;
}

.empty-state--compact {
  min-height: 140px;
  padding: 16px 8px;
}

.empty-state__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  margin-bottom: 6px;
  border-radius: 14px;
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.08);
  color: var(--color-primary, #1677ff);
  font-size: 22px;
}

.empty-state__title {
  margin: 0;
  color: var(--app-text, #1f2937);
  font-size: 13.5px;
  font-weight: 600;
}

.empty-state__desc {
  margin: 0;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  line-height: 1.6;
}
</style>
