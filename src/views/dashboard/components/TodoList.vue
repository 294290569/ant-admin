<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { CheckCircleFilled, ClockCircleOutlined } from '@ant-design/icons-vue'
import type { CheckboxChangeEvent } from 'ant-design-vue/es/checkbox/interface'
import type { DashboardTodo } from '@/types'
import SectionCard from './SectionCard.vue'
import EmptyState from './EmptyState.vue'

const props = defineProps<{
  todos: DashboardTodo[]
  /** 本地勾选状态的隔离维度（当前登录用户 id），避免不同账号互相影响 */
  scope: string | number
}>()

const PRIORITY_META: Record<DashboardTodo['priority'], { label: string }> = {
  high: { label: '高优先级' },
  medium: { label: '中优先级' },
  low: { label: '低优先级' },
}

const localDone = ref<Record<number, boolean>>({})

const storageKey = computed(() => `ant-admin:dashboard:todos:${props.scope}`)
const total = computed(() => props.todos.length)

function priorityMeta(priority: DashboardTodo['priority']): { label: string } {
  return PRIORITY_META[priority] ?? { label: '普通' }
}

function isDone(todo: DashboardTodo): boolean {
  return localDone.value[todo.id] ?? Boolean(todo.done)
}

const doneCount = computed(() => props.todos.reduce((count, todo) => count + (isDone(todo) ? 1 : 0), 0))
const progressPercent = computed(() => (total.value ? Math.round((doneCount.value / total.value) * 100) : 0))
const allDone = computed(() => total.value > 0 && doneCount.value === total.value)
const subtitle = '按优先级处理，勾选进度仅保存在当前浏览器'

function readStored(): Record<string, boolean> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(storageKey.value)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const result: Record<string, boolean> = {}
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === 'boolean') result[key] = value
    }
    return result
  } catch {
    return {}
  }
}

function persist(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(storageKey.value, JSON.stringify(localDone.value))
  } catch {
    // 隐私模式或存储受限时忽略持久化失败，内存中的勾选仍然生效
  }
}

function syncFromProps(): void {
  const stored = readStored()
  const next: Record<number, boolean> = {}
  for (const todo of props.todos) {
    const saved = stored[String(todo.id)]
    next[todo.id] = typeof saved === 'boolean' ? saved : Boolean(todo.done)
  }
  localDone.value = next
}

function onToggle(todo: DashboardTodo, event: CheckboxChangeEvent): void {
  localDone.value = {
    ...localDone.value,
    [todo.id]: Boolean(event.target.checked),
  }
  persist()
}

function resetTodos(): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(storageKey.value)
    } catch {
      // ignore
    }
  }
  syncFromProps()
}

watch([() => props.todos, storageKey], syncFromProps, { immediate: true })
</script>

<template>
  <SectionCard class="todo-card" title="待办事项" :subtitle="subtitle">
    <template #extra>
      <div v-if="total" class="todo-extra">
        <span class="todo-extra__count">
          <strong>{{ doneCount }}</strong>
          / {{ total }} 已完成
        </span>
        <button v-if="doneCount > 0" type="button" class="todo-reset" @click="resetTodos">重置</button>
      </div>
    </template>

    <template v-if="total">
      <div
        class="todo-progress"
        role="progressbar"
        :aria-valuenow="doneCount"
        aria-valuemin="0"
        :aria-valuemax="total"
        :aria-label="`待办完成进度 ${progressPercent}%`"
      >
        <span class="todo-progress__bar" :style="{ width: `${progressPercent}%` }" />
      </div>

      <ul class="todo-list">
        <li
          v-for="todo in todos"
          :key="todo.id"
          class="todo-item"
          :class="{ 'is-done': isDone(todo) }"
        >
          <a-checkbox
            class="todo-item__check"
            :checked="isDone(todo)"
            :aria-label="`${isDone(todo) ? '取消完成' : '标记完成'}：${todo.title}`"
            @change="onToggle(todo, $event)"
          />
          <div class="todo-item__main">
            <div class="todo-item__row">
              <span class="todo-item__title">{{ todo.title }}</span>
              <span class="priority" :class="`priority--${todo.priority}`">
                {{ priorityMeta(todo.priority).label }}
              </span>
            </div>
            <p class="todo-item__desc">{{ todo.description }}</p>
            <div class="todo-item__meta">
              <ClockCircleOutlined aria-hidden="true" />
              <span>截止 {{ todo.deadline }}</span>
            </div>
          </div>
        </li>
      </ul>

      <div v-if="allDone" class="todo-done" role="status">
        <CheckCircleFilled aria-hidden="true" />
        <span>全部待办已完成，今天也辛苦了</span>
      </div>
    </template>

    <EmptyState
      v-else
      title="暂无待办"
      description="当前没有需要处理的事项，享受片刻轻松"
    />
  </SectionCard>
</template>

<style scoped lang="less">
.todo-extra {
  display: flex;
  align-items: center;
  gap: 8px;
}

.todo-extra__count {
  color: var(--app-text-secondary, #667085);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
  white-space: nowrap;
}

.todo-extra__count strong {
  color: var(--app-text-strong, #101828);
  font-size: 13px;
  font-weight: 700;
}

.todo-reset {
  padding: 2px 8px;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 7px;
  background: transparent;
  color: var(--app-text-secondary, #667085);
  font-size: 11.5px;
  line-height: 1.6;
  cursor: pointer;
  transition:
    color 0.18s ease,
    border-color 0.18s ease,
    background-color 0.18s ease;
}

.todo-reset:hover {
  border-color: rgba(var(--primary-rgb, 22, 119, 255), 0.3);
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.06);
  color: var(--color-primary, #1677ff);
}

.todo-reset:focus-visible {
  outline: 2px solid rgba(var(--primary-rgb, 22, 119, 255), 0.45);
  outline-offset: 2px;
}

.todo-progress {
  height: 6px;
  margin-bottom: 12px;
  overflow: hidden;
  border-radius: 999px;
  background: #eef1f5;
}

.todo-progress__bar {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--color-primary, #1677ff), rgba(var(--primary-rgb, 22, 119, 255), 0.55));
  transition: width 0.36s cubic-bezier(0.22, 0.61, 0.36, 1);
}

.todo-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  margin: 0 -8px;
  padding: 0;
  list-style: none;
}

.todo-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
  padding: 10px 8px;
  border-radius: 10px;
  transition: background-color 0.18s ease;
}

.todo-item:hover {
  background: #f8fafc;
}

.todo-item__check {
  flex: 0 0 auto;
  margin-top: 2px;
}

.todo-item__check :deep(.ant-checkbox-inner) {
  border-radius: 6px;
}

.todo-item__main {
  flex: 1;
  min-width: 0;
}

.todo-item__row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
  min-width: 0;
}

.todo-item__title {
  color: var(--app-text, #1f2937);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.5;
  transition: color 0.18s ease;
}

.priority {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  height: 19px;
  padding: 0 6px;
  border-radius: 6px;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1;
  white-space: nowrap;
}

.priority--high {
  background: #fef3f2;
  color: #b42318;
}

.priority--medium {
  background: #fffaeb;
  color: #b54708;
}

.priority--low {
  background: #eff8ff;
  color: #175cd3;
}

.todo-item__desc {
  margin: 3px 0 0;
  color: var(--app-text-secondary, #667085);
  font-size: 12px;
  line-height: 1.6;
  transition: color 0.18s ease;
}

.todo-item__meta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 5px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11px;
  line-height: 1.5;
}

.todo-item__meta :deep(.anticon) {
  font-size: 11px;
}

.todo-item.is-done .todo-item__title {
  color: var(--app-text-tertiary, #98a2b3);
  text-decoration: line-through;
  text-decoration-color: rgba(152, 162, 179, 0.65);
}

.todo-item.is-done .todo-item__desc {
  color: var(--app-text-tertiary, #98a2b3);
}

.todo-item.is-done .priority {
  opacity: 0.6;
}

.todo-done {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  padding: 9px 12px;
  border-radius: 10px;
  background: #ecfdf3;
  color: #067647;
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.5;
}

.todo-done :deep(.anticon) {
  font-size: 14px;
}

@media (max-width: 767px) {
  .todo-item {
    padding: 9px 8px;
    gap: 8px;
  }

  .todo-item__title {
    font-size: 13px;
  }
}
</style>
