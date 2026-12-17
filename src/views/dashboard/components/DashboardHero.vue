<script setup lang="ts">
import { computed } from 'vue'
import dayjs from 'dayjs'
import {
  CalendarOutlined,
  ClockCircleOutlined,
  DashboardOutlined,
  EyeOutlined,
  ReloadOutlined,
} from '@ant-design/icons-vue'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { formatDateTime, getGreeting, getInitial } from '@/utils/format'
import { mixHex, normalizeHex, toRgba } from '../utils/color'
import { isReadOnly } from '../utils/permission'

const props = defineProps<{
  range: 7 | 30
  loading: boolean
  generatedAt?: string
}>()

const emit = defineEmits<{
  (e: 'change-range', value: 7 | 30): void
  (e: 'refresh'): void
}>()

const RANGE_OPTIONS = [
  { label: '近 7 天', value: 7 },
  { label: '近 30 天', value: 30 },
]

const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

const authStore = useAuthStore()
const appStore = useAppStore()

const today = dayjs()
const greeting = getGreeting()
const dateText = `${today.format('YYYY年M月D日')} ${WEEKDAYS[today.day()] ?? ''}`

const user = computed(() => authStore.user)
const displayName = computed(() => user.value?.nickname || user.value?.username || '朋友')
const initial = computed(() => getInitial(displayName.value))
const roleLine = computed(() =>
  [user.value?.roleName, user.value?.department].filter(Boolean).join(' · '),
)
const readOnly = computed(() => isReadOnly((code) => authStore.hasPermission(code)))

const avatarColor = computed(() =>
  normalizeHex(user.value?.avatarColor, appStore.settings.primaryColor || '#1677ff'),
)
const avatarStyle = computed(() => ({
  background: `linear-gradient(135deg, ${avatarColor.value} 0%, ${mixHex(avatarColor.value, '#ffffff', 0.28)} 100%)`,
  boxShadow: `0 10px 22px -10px ${toRgba(avatarColor.value, 0.75)}`,
}))

const updatedText = computed(() => {
  if (props.generatedAt) return formatDateTime(props.generatedAt, 'HH:mm:ss')
  return props.loading ? '加载中…' : '—'
})

const periodText = computed(() => {
  if (!props.generatedAt) return props.loading ? '加载中…' : '—'
  const end = dayjs(props.generatedAt)
  if (!end.isValid()) return '—'
  const start = end.subtract(props.range - 1, 'day')
  return `${start.format('YYYY-MM-DD')} 至 ${end.format('YYYY-MM-DD')}`
})

function onRangeChange(value: string | number): void {
  emit('change-range', value === 30 ? 30 : 7)
}

function onRefresh(): void {
  emit('refresh')
}
</script>

<template>
  <section class="hero panel" aria-labelledby="dashboard-greeting">
    <div class="hero__content">
      <div class="hero__main">
        <div class="hero__avatar" :style="avatarStyle" aria-hidden="true">
          <span class="hero__avatar-text">{{ initial }}</span>
          <i class="hero__avatar-dot" />
        </div>
        <div class="hero__copy">
          <div class="hero__meta">
            <span class="hero__badge">
              <DashboardOutlined aria-hidden="true" />
              数据工作台
            </span>
            <span class="hero__date">
              <CalendarOutlined aria-hidden="true" />
              {{ dateText }}
            </span>
            <span
              v-if="readOnly"
              class="hero__readonly"
              title="当前账号仅有查看权限，操作入口会按权限自动隐藏"
            >
              <EyeOutlined aria-hidden="true" />
              只读视角
            </span>
          </div>
          <h1 id="dashboard-greeting" class="hero__title">{{ greeting }}，{{ displayName }}</h1>
          <p class="hero__desc">
            <template v-if="roleLine">{{ roleLine }} · </template>
            这是你近 {{ range }} 天的经营概览与待办事项。
          </p>
        </div>
      </div>

      <div class="hero__controls">
        <div class="hero__range" role="group" aria-label="统计周期">
          <span class="hero__range-label">统计周期</span>
          <a-segmented :value="range" :options="RANGE_OPTIONS" @change="onRangeChange" />
        </div>
        <a-button class="hero__refresh" :loading="loading" @click="onRefresh">
          <template #icon>
            <ReloadOutlined aria-hidden="true" />
          </template>
          刷新数据
        </a-button>
      </div>
    </div>

    <div class="hero__foot">
      <span class="hero__foot-item">
        <CalendarOutlined aria-hidden="true" />
        统计周期：{{ periodText }}
      </span>
      <span class="hero__foot-sep" aria-hidden="true" />
      <span class="hero__foot-item">
        <ClockCircleOutlined aria-hidden="true" />
        数据更新于 {{ updatedText }}
      </span>
    </div>
  </section>
</template>

<style scoped lang="less">
.hero {
  position: relative;
  overflow: hidden;
  padding: 23px 26px 17px;
  border-color: rgba(var(--primary-rgb, 22, 119, 255), 0.14);
  background:
    radial-gradient(420px 240px at 100% -30%, rgba(var(--primary-rgb, 22, 119, 255), 0.14), transparent 72%),
    radial-gradient(280px 200px at 78% 130%, rgba(var(--primary-rgb, 22, 119, 255), 0.06), transparent 70%),
    var(--app-surface, #ffffff);
}

.hero::after {
  position: absolute;
  top: 50%;
  right: 58px;
  width: 208px;
  height: 208px;
  margin-top: -104px;
  border: 1px dashed rgba(var(--primary-rgb, 22, 119, 255), 0.16);
  border-radius: 50%;
  content: '';
  pointer-events: none;
}

.hero__content {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px 24px;
}

.hero__main {
  display: flex;
  align-items: center;
  gap: 15px;
  min-width: 0;
}

.hero__avatar {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border-radius: 16px;
  color: #ffffff;
  font-size: 21px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1;
  user-select: none;
}

.hero__avatar-text {
  transform: translateY(-1px);
}

.hero__avatar-dot {
  position: absolute;
  right: -3px;
  bottom: -3px;
  width: 13px;
  height: 13px;
  border: 2px solid #ffffff;
  border-radius: 50%;
  background: #12b76a;
  box-shadow: 0 0 0 2px rgba(18, 183, 106, 0.14);
}

.hero__copy {
  min-width: 0;
}

.hero__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 10px;
  margin-bottom: 5px;
}

.hero__badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 23px;
  padding: 0 9px;
  border-radius: 999px;
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.09);
  color: var(--color-primary, #1677ff);
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1;
  white-space: nowrap;
}

.hero__badge :deep(.anticon) {
  font-size: 12px;
}

.hero__date {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--app-text-secondary, #667085);
  font-size: 12px;
  line-height: 1.5;
  white-space: nowrap;
}

.hero__date :deep(.anticon) {
  font-size: 12px;
}

.hero__readonly {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 23px;
  padding: 0 8px;
  border: 1px solid #fde9b8;
  border-radius: 999px;
  background: #fffaeb;
  color: #b54708;
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}

.hero__readonly :deep(.anticon) {
  font-size: 11px;
}

.hero__title {
  margin: 0;
  color: var(--app-text-strong, #101828);
  font-size: 25px;
  font-weight: 700;
  letter-spacing: -0.022em;
  line-height: 1.32;
}

.hero__desc {
  margin: 5px 0 0;
  color: var(--app-text-secondary, #667085);
  font-size: 13px;
  line-height: 1.6;
}

.hero__controls {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.hero__range {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.hero__range-label {
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  line-height: 1.5;
  white-space: nowrap;
}

.hero :deep(.ant-segmented) {
  padding: 3px;
  border-radius: 10px;
  background: rgba(241, 244, 248, 0.92);
}

.hero :deep(.ant-segmented-item) {
  border-radius: 8px;
  color: var(--app-text-secondary, #667085);
  font-size: 13px;
  transition: color 0.18s ease;
}

.hero :deep(.ant-segmented-item-label) {
  min-height: 28px;
  padding: 0 12px;
  line-height: 28px;
}

.hero :deep(.ant-segmented-item-selected) {
  color: var(--color-primary, #1677ff);
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(16, 24, 40, 0.08);
}

.hero :deep(.ant-segmented-thumb) {
  border-radius: 8px;
}

.hero__refresh {
  height: 36px;
  border-radius: 10px;
}

.hero__foot {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px 12px;
  margin-top: 17px;
  padding-top: 11px;
  border-top: 1px dashed var(--app-border-light, #eef1f5);
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
  line-height: 1.5;
}

.hero__foot-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.hero__foot-item :deep(.anticon) {
  font-size: 11.5px;
}

.hero__foot-sep {
  width: 1px;
  height: 10px;
  background: var(--app-border, #e4e7ec);
}

@media (max-width: 991px) {
  .hero {
    padding: 20px 20px 15px;
  }

  .hero__title {
    font-size: 23px;
  }
}

@media (max-width: 767px) {
  .hero {
    padding: 17px 16px 13px;
  }

  .hero__main {
    gap: 12px;
  }

  .hero__avatar {
    width: 44px;
    height: 44px;
    border-radius: 13px;
    font-size: 18px;
  }

  .hero__title {
    font-size: 21px;
  }

  .hero__desc {
    font-size: 12.5px;
  }

  .hero__controls {
    width: 100%;
  }

  .hero__range {
    flex: 1 1 auto;
  }

  .hero__range-label {
    display: none;
  }

  .hero__refresh {
    flex: 0 0 auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero :deep(.ant-segmented-item),
  .hero :deep(.ant-segmented-thumb) {
    transition: none;
  }
}
</style>
