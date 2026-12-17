<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ExclamationCircleOutlined, ReloadOutlined, WarningFilled } from '@ant-design/icons-vue'
import { getDashboardOverviewApi } from '@/api/dashboard'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import type { DashboardOverview } from '@/types'
import DashboardHero from './components/DashboardHero.vue'
import DashboardSkeleton from './components/DashboardSkeleton.vue'
import StatCard from './components/StatCard.vue'
import TrendChart from './components/TrendChart.vue'
import ChannelChart from './components/ChannelChart.vue'
import TopProducts from './components/TopProducts.vue'
import RecentOrders from './components/RecentOrders.vue'
import TodoList from './components/TodoList.vue'
import QuickActions from './components/QuickActions.vue'

const authStore = useAuthStore()
const appStore = useAppStore()

const activeRange = ref<7 | 30>(7)
const overview = ref<DashboardOverview | null>(null)
const loading = ref(true)
const errorMessage = ref('')

let requestSeq = 0
let disposed = false

const primaryColor = computed(() => appStore.settings.primaryColor)
const todoScope = computed(() => authStore.user?.id ?? authStore.user?.username ?? 'guest')

/** 仅当数据与当前选中的时间范围一致时才用于渲染，避免范围切换时错位展示旧数据 */
const currentData = computed<DashboardOverview | null>(() => {
  const data = overview.value
  return data && data.range === activeRange.value ? data : null
})

const showSkeleton = computed(() => !currentData.value && !errorMessage.value)
const showError = computed(() => !currentData.value && Boolean(errorMessage.value))
const showRefreshError = computed(() => Boolean(errorMessage.value) && Boolean(currentData.value))

function resolveErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return '数据加载失败，请稍后重试'
}

async function fetchOverview(range: 7 | 30): Promise<void> {
  const seq = ++requestSeq
  loading.value = true
  errorMessage.value = ''
  try {
    const result = await getDashboardOverviewApi(range)
    if (disposed || seq !== requestSeq) return
    overview.value = result
  } catch (error) {
    if (disposed || seq !== requestSeq) return
    errorMessage.value = resolveErrorMessage(error)
  } finally {
    if (!disposed && seq === requestSeq) loading.value = false
  }
}

function reload(): void {
  void fetchOverview(activeRange.value)
}

function handleRangeChange(value: 7 | 30): void {
  if (value === activeRange.value) return
  activeRange.value = value
  void fetchOverview(value)
}

onMounted(() => {
  void fetchOverview(activeRange.value)
})

onBeforeUnmount(() => {
  disposed = true
  requestSeq += 1
})
</script>

<template>
  <div class="dashboard" :aria-busy="loading">
    <DashboardHero
      :range="activeRange"
      :loading="loading"
      :generated-at="currentData?.generatedAt"
      @change-range="handleRangeChange"
      @refresh="reload"
    />

    <div v-if="showRefreshError" class="dashboard__notice" role="alert">
      <WarningFilled class="dashboard__notice-icon" aria-hidden="true" />
      <span class="dashboard__notice-text">
        刷新失败：{{ errorMessage }}，当前展示上一次成功加载的数据。
      </span>
      <button type="button" class="dashboard__notice-action" @click="reload">重试</button>
    </div>

    <DashboardSkeleton v-if="showSkeleton" />

    <div v-else-if="showError" class="panel dashboard-error" role="alert">
      <span class="dashboard-error__icon" aria-hidden="true">
        <ExclamationCircleOutlined />
      </span>
      <h2 class="dashboard-error__title">工作台数据加载失败</h2>
      <p class="dashboard-error__desc">{{ errorMessage || '请检查网络连接后重试' }}</p>
      <a-button type="primary" :loading="loading" @click="reload">
        <template #icon>
          <ReloadOutlined aria-hidden="true" />
        </template>
        重新加载
      </a-button>
      <p class="dashboard-error__hint">若多次失败，请稍后再试或联系管理员</p>
    </div>

    <template v-else-if="currentData">
      <section class="kpi-grid" aria-label="核心经营指标">
        <StatCard
          v-for="stat in currentData.stats"
          :key="stat.key"
          :stat="stat"
          :primary-color="primaryColor"
        />
      </section>

      <section class="dash-grid" aria-label="经营趋势与渠道分析">
        <TrendChart
          class="dash-grid__span-8"
          :trend="currentData.trend"
          :range="currentData.range"
          :primary-color="primaryColor"
        />
        <ChannelChart class="dash-grid__span-4" :channel-share="currentData.channelShare" />
      </section>

      <section class="dash-grid" aria-label="热销商品与最近订单">
        <TopProducts
          class="dash-grid__span-4"
          :products="currentData.topProducts"
          :range="currentData.range"
        />
        <RecentOrders
          class="dash-grid__span-8"
          :orders="currentData.recentOrders"
          :range="currentData.range"
        />
      </section>

      <section class="dash-grid" aria-label="待办事项与快捷入口">
        <TodoList
          class="dash-grid__span-8"
          :todos="currentData.todos"
          :scope="todoScope"
        />
        <QuickActions class="dash-grid__span-4" />
      </section>
    </template>
  </div>
</template>

<style scoped lang="less">
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 18px;
  width: 100%;
  min-width: 0;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.dash-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 18px;
  align-items: stretch;
}

.dash-grid__span-8 {
  grid-column: span 8;
  min-width: 0;
}

.dash-grid__span-4 {
  grid-column: span 4;
  min-width: 0;
}

.dashboard__notice {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 9px 12px;
  border: 1px solid #fde9b8;
  border-radius: 12px;
  background: #fffaeb;
  color: #b54708;
  font-size: 12.5px;
  line-height: 1.6;
}

.dashboard__notice-icon {
  flex: 0 0 auto;
  color: #d97706;
  font-size: 14px;
}

.dashboard__notice-text {
  flex: 1;
  min-width: 160px;
}

.dashboard__notice-action {
  flex: 0 0 auto;
  padding: 3px 10px;
  border: 1px solid #f5d38a;
  border-radius: 7px;
  background: #ffffff;
  color: #b54708;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    background-color 0.18s ease;
}

.dashboard__notice-action:hover {
  border-color: #e9b949;
  background: #fff7e0;
}

.dashboard__notice-action:focus-visible {
  outline: 2px solid rgba(217, 119, 6, 0.45);
  outline-offset: 2px;
}

.dashboard-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 380px;
  padding: 48px 24px;
  text-align: center;
}

.dashboard-error__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 58px;
  height: 58px;
  border-radius: 18px;
  background: #fffaeb;
  color: #d97706;
  font-size: 27px;
}

.dashboard-error__title {
  margin: 16px 0 0;
  color: var(--app-text-strong, #101828);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.01em;
  line-height: 1.5;
}

.dashboard-error__desc {
  max-width: 420px;
  margin: 6px 0 18px;
  color: var(--app-text-secondary, #667085);
  font-size: 13px;
  line-height: 1.65;
}

.dashboard-error__hint {
  margin: 14px 0 0;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
  line-height: 1.5;
}

@media (max-width: 1340px) {
  .dash-grid__span-8,
  .dash-grid__span-4 {
    grid-column: span 12;
  }
}

@media (max-width: 1240px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  .dashboard {
    gap: 14px;
  }

  .dash-grid {
    gap: 14px;
  }

  .kpi-grid {
    gap: 12px;
  }
}

@media (max-width: 560px) {
  .kpi-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
